import { createHash, randomUUID } from "node:crypto";
import { rm } from "node:fs/promises";
import { resolve } from "node:path";
import {
  ApiError,
  KidProfile,
  LoginResponse,
  QuizAttemptResult,
  QuizAttemptSummary,
  QuizQuestionsPayload,
  listResponse,
} from "@linooks/contracts";
import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { count, eq, inArray } from "drizzle-orm";
import type { InjectOptions, LightMyRequestResponse } from "fastify";
import { DatabaseService } from "../src/database/database.service";
import {
  badgeAwards,
  badges,
  books,
  coinSettings,
  coinTransactions,
  kids,
  quizAttempts,
  quizChoices,
  quizQuestions,
  quizzes,
  rewardGrants,
} from "../src/database/schema";
import { QueueService } from "../src/infrastructure/queue.service";
import { RedisService } from "../src/infrastructure/redis.service";
import { MediaService } from "../src/modules/media/media.service";
import { RewardsService } from "../src/modules/rewards/rewards.service";
import { ContentFixture } from "./content-fixture";

const IP = "198.51.100.245";
type Account = Parameters<ContentFixture["account"]>[0];
type QuizFixture = {
  bookId: number;
  quizId: number;
  answers: { questionId: number; choiceIds: number[] }[];
  wrong: { questionId: number; choiceIds: number[] }[];
};

describe("Quiz HTTP integration (real PostgreSQL, child proof and transaction rewards)", () => {
  let app: NestFastifyApplication | undefined;
  let fixture: ContentFixture;
  let database: DatabaseService;
  let redis: RedisService;
  let queue: QueueService;
  let media: MediaService;
  let kidA: KidProfile;
  let kidB: KidProfile;
  let quiz: QuizFixture;
  let lateQuiz: QuizFixture;
  let perfectBadgeId = 0;
  let coinAmount = 0;
  const sessions = new Map<Account, LoginResponse>();
  const ownedSettingIds: number[] = [];
  const pin = "2468";
  const directory = resolve(__dirname, "../.runtime/test-quiz-media", randomUUID());
  const envKeys = [
    "RATE_LIMIT_AUTH_MAX",
    "RATE_LIMIT_MAX",
    "MEDIA_STORAGE",
    "MEDIA_DIRECTORY",
  ] as const;
  const previous = new Map(envKeys.map((key) => [key, process.env[key]]));

  function request(options: InjectOptions): Promise<LightMyRequestResponse> {
    if (!app) throw new Error("Quiz application unavailable");
    return app.inject({ remoteAddress: IP, ...options });
  }
  function auth(account: Account = "parentA", kidId?: number) {
    return {
      authorization: `Bearer ${sessions.get(account)?.accessToken}`,
      ...(kidId ? { "x-kid-id": String(kidId) } : {}),
    };
  }
  function error(
    response: LightMyRequestResponse,
    status: number,
    code: ApiError["error"]["code"],
  ) {
    expect(response.statusCode).toBe(status);
    const result = ApiError.parse(response.json());
    expect(result.error.code).toBe(code);
    expect(response.body).not.toMatch(/is_correct|isCorrect|password_hash|pinHash/);
  }
  async function createKid(account: Account, name: string) {
    const response = await request({
      method: "POST",
      url: "/api/v1/kids",
      headers: auth(account),
      payload: { name: `Synthetic ${name} ${fixture.runId.slice(0, 8)}`, birthYear: 2020, pin },
    });
    expect(response.statusCode).toBe(201);
    const kid = KidProfile.parse(response.json());
    fixture.kidIds.push(kid.id);
    return kid;
  }
  async function verify(kidId: number, account: Account = "parentA") {
    const response = await request({
      method: "POST",
      url: "/api/v1/auth/kid",
      headers: auth(account),
      payload: { kidId, pin },
    });
    expect(response.statusCode).toBe(204);
  }
  async function seedQuiz(label: string, passingScore = 60): Promise<QuizFixture> {
    const [book] = await database.db
      .insert(books)
      .values({
        title: `${fixture.prefix} ${label}`,
        slug: `${fixture.prefix}-${label}`,
        languageId: fixture.languageEn,
        levelId: fixture.levelId,
        ageRating: "6-8",
        coverKey: fixture.coverKey,
        pageCount: 1,
        status: "published",
        publishedAt: new Date(),
      })
      .returning();
    fixture.bookIds.push(book.id);
    const [row] = await database.db
      .insert(quizzes)
      .values({
        bookId: book.id,
        creatorId: fixture.account("admin").id,
        title: `${fixture.prefix} ${label} quiz`,
        points: 10,
        passingScore,
      })
      .returning();
    fixture.quizIds.push(row.id);
    const answers: QuizFixture["answers"] = [];
    const wrong: QuizFixture["wrong"] = [];
    for (let position = 1; position <= 2; position++) {
      const [question] = await database.db
        .insert(quizQuestions)
        .values({
          quizId: row.id,
          position,
          type: position === 1 ? "multiple_choice" : "true_false",
          text: `Synthetic question ${position}`,
          imageUrl: fixture.coverKey,
        })
        .returning();
      const choices = await database.db
        .insert(quizChoices)
        .values([
          { questionId: question.id, position: 1, text: "Synthetic correct", isCorrect: true },
          { questionId: question.id, position: 2, text: "Synthetic wrong", isCorrect: false },
        ])
        .returning();
      answers.push({ questionId: question.id, choiceIds: [choices[0].id] });
      wrong.push({ questionId: question.id, choiceIds: [choices[1].id] });
    }
    return { bookId: book.id, quizId: row.id, answers, wrong };
  }
  async function balance(kidId: number) {
    const [row] = await database.db
      .select({ value: kids.coinsBalance })
      .from(kids)
      .where(eq(kids.id, kidId));
    return row.value;
  }
  function submit(
    kidId: number,
    input = { quizId: quiz.quizId, answers: quiz.answers, durationSec: 10 },
    key?: string,
  ) {
    return request({
      method: "POST",
      url: "/api/v1/quiz-attempts",
      headers: { ...auth("parentA", kidId), ...(key ? { "idempotency-key": key } : {}) },
      payload: input,
    });
  }

  beforeAll(async () => {
    process.env.RATE_LIMIT_AUTH_MAX = "1000";
    process.env.RATE_LIMIT_MAX = "10000";
    process.env.MEDIA_STORAGE = "local";
    process.env.MEDIA_DIRECTORY = directory;
    const { createApplication } = await import("../src/application");
    app = await createApplication({ logger: false });
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
    database = app.get(DatabaseService);
    redis = app.get(RedisService);
    queue = app.get(QueueService);
    media = app.get(MediaService);
    fixture = new ContentFixture(database, media);
    await fixture.seed();
    // The isolated runner starts without development seed data; own this award and its cleanup.
    const [perfectBadge] = await database.db
      .insert(badges)
      .values({
        title: `${fixture.prefix} perfect quiz`,
        description: "Synthetic perfect quiz award",
        iconKey: fixture.coverKey,
        metric: "perfect_quizzes",
        targetValue: 1,
      })
      .returning();
    perfectBadgeId = perfectBadge.id;
    fixture.badgeIds.push(perfectBadge.id);
    for (const account of ["parentA", "parentB", "teacher"] as const) {
      const response = await request({
        method: "POST",
        url: "/api/v1/auth/login",
        payload: { username: fixture.account(account).username, password: fixture.password },
      });
      expect(response.statusCode).toBe(200);
      sessions.set(account, LoginResponse.parse(response.json()));
    }
    kidA = await createKid("parentA", "Reader A");
    kidB = await createKid("parentB", "Reader B");
    quiz = await seedQuiz("main");
    lateQuiz = await seedQuiz("later-perfect", 50);
    const [setting] = await database.db
      .select()
      .from(coinSettings)
      .where(eq(coinSettings.action, "quiz_pass"));
    coinAmount = setting?.amount ?? 0;
  });

  afterAll(async () => {
    try {
      if (fixture && queue) await fixture.cleanup(queue);
    } finally {
      try {
        if (database && ownedSettingIds.length)
          await database.db.delete(coinSettings).where(inArray(coinSettings.id, ownedSettingIds));
        if (redis?.client.status === "ready") {
          const ipHash = createHash("sha256").update(IP).digest("hex");
          const keys = [`linooks:rate:auth:${ipHash}`, `linooks:rate:general:${ipHash}`];
          for (const session of sessions.values()) {
            const claims = JSON.parse(
              Buffer.from(session.accessToken.split(".")[1], "base64url").toString("utf8"),
            ) as { sid: string };
            for (const kidId of fixture?.kidIds ?? [])
              keys.push(`linooks:kid-pin:${session.user.id}:${claims.sid}:${kidId}`);
          }
          await redis.client.del(...keys);
        }
      } finally {
        try {
          await app?.close();
        } finally {
          await rm(directory, { recursive: true, force: true });
          for (const key of envKeys) {
            const value = previous.get(key);
            if (value === undefined) Reflect.deleteProperty(process.env, key);
            else process.env[key] = value;
          }
        }
      }
    }
  });

  it("requires an owned PIN-verified child and never returns correctness in GET quiz", async () => {
    error(
      await request({ method: "GET", url: `/api/v1/books/${quiz.bookId}/quiz` }),
      401,
      "UNAUTHENTICATED",
    );
    error(
      await request({ method: "GET", url: `/api/v1/books/${quiz.bookId}/quiz`, headers: auth() }),
      403,
      "FORBIDDEN",
    );
    error(
      await request({
        method: "GET",
        url: `/api/v1/books/${quiz.bookId}/quiz`,
        headers: auth("parentA", kidB.id),
      }),
      404,
      "NOT_FOUND",
    );
    error(
      await request({
        method: "GET",
        url: `/api/v1/books/${quiz.bookId}/quiz`,
        headers: auth("parentA", kidA.id),
      }),
      403,
      "FORBIDDEN",
    );
    await verify(kidA.id);
    const response = await request({
      method: "GET",
      url: `/api/v1/books/${quiz.bookId}/quiz`,
      headers: auth("parentA", kidA.id),
    });
    expect(response.statusCode).toBe(200);
    const payload = QuizQuestionsPayload.parse(response.json());
    expect(payload.questions).toHaveLength(2);
    expect(payload.questions[0].imageUrl).toContain("signature=");
    expect(response.body).not.toMatch(/is_correct|isCorrect|creatorId/);
  });

  it("validates POST request, role and child scope before creating an attempt", async () => {
    const input = { quizId: quiz.quizId, answers: quiz.answers, durationSec: 10 };
    error(
      await request({ method: "POST", url: "/api/v1/quiz-attempts", payload: input }),
      401,
      "UNAUTHENTICATED",
    );
    error(
      await request({
        method: "POST",
        url: "/api/v1/quiz-attempts",
        headers: auth("teacher", kidA.id),
        payload: input,
      }),
      403,
      "FORBIDDEN",
    );
    error(
      await request({
        method: "POST",
        url: "/api/v1/quiz-attempts",
        headers: auth("parentA", kidB.id),
        payload: input,
      }),
      404,
      "NOT_FOUND",
    );
    error(
      await submit(kidA.id, { ...input, answers: [quiz.answers[0], quiz.answers[0]] }),
      400,
      "VALIDATION_ERROR",
    );
    error(
      await submit(kidA.id, {
        ...input,
        answers: [
          { ...quiz.answers[0], choiceIds: [quiz.answers[1].choiceIds[0]] },
          quiz.answers[1],
        ],
      }),
      400,
      "VALIDATION_ERROR",
    );
    const [rows] = await database.db
      .select({ value: count() })
      .from(quizAttempts)
      .where(eq(quizAttempts.kidId, kidA.id));
    expect(rows.value).toBe(0);
  });

  it("server grades wrong answers and ignores forged score/reward fields", async () => {
    const response = await request({
      method: "POST",
      url: "/api/v1/quiz-attempts",
      headers: auth("parentA", kidA.id),
      payload: {
        quizId: quiz.quizId,
        answers: quiz.wrong,
        durationSec: 12,
        scorePercent: 100,
        coinsEarned: 5000,
        kidId: kidB.id,
      },
    });
    expect(response.statusCode).toBe(200);
    expect(QuizAttemptResult.parse(response.json())).toMatchObject({
      scorePercent: 0,
      passed: false,
      correctCount: 0,
      totalQuestions: 2,
      coinsEarned: 0,
      pointsEarned: 0,
      newBadges: [],
    });
    expect(await balance(kidA.id)).toBe(0);
    expect(await balance(kidB.id)).toBe(0);
  });

  it("concurrent HTTP retries return one attempt, coin credit and badge award set", async () => {
    const key = randomUUID();
    const responses = await Promise.all([
      submit(kidA.id, undefined, key),
      submit(kidA.id, undefined, key),
      submit(kidA.id, undefined, key),
    ]);
    for (const response of responses) expect(response.statusCode).toBe(200);
    const results = responses.map((response) => QuizAttemptResult.parse(response.json()));
    expect(new Set(results.map((result) => result.attemptId)).size).toBe(1);
    for (const result of results)
      expect(result).toMatchObject({
        scorePercent: 100,
        passed: true,
        coinsEarned: coinAmount,
        pointsEarned: 10,
      });
    expect(await balance(kidA.id)).toBe(coinAmount);
    const ledger = await database.db
      .select()
      .from(coinTransactions)
      .where(eq(coinTransactions.kidId, kidA.id));
    expect(ledger).toHaveLength(coinAmount ? 1 : 0);
    const grants = await database.db
      .select()
      .from(rewardGrants)
      .where(eq(rewardGrants.kidId, kidA.id));
    expect(grants).toHaveLength(1);
    expect(grants[0].coinsEarned).toBe(coinAmount);
    expect(results[0].newBadges.every((badge) => badge.iconUrl.includes("signature="))).toBe(true);
    const duplicateAwards = await database.db
      .select({ badgeId: badgeAwards.badgeId, value: count() })
      .from(badgeAwards)
      .where(eq(badgeAwards.kidId, kidA.id))
      .groupBy(badgeAwards.badgeId);
    expect(duplicateAwards.every((award) => award.value === 1)).toBe(true);
    error(
      await submit(kidA.id, { quizId: quiz.quizId, answers: quiz.wrong, durationSec: 10 }, key),
      409,
      "CONFLICT",
    );
  });

  it("body fingerprints deduplicate transport retries, while new attempts do not farm coins or points", async () => {
    const input = { quizId: quiz.quizId, answers: quiz.answers, durationSec: 19 };
    const response = await submit(kidA.id, input);
    const replay = await submit(kidA.id, { ...input, answers: [...quiz.answers].reverse() });
    const result = QuizAttemptResult.parse(response.json());
    expect(QuizAttemptResult.parse(replay.json())).toEqual(result);
    expect(result).toMatchObject({ coinsEarned: 0, pointsEarned: 0, newBadges: [] });
    expect(await balance(kidA.id)).toBe(coinAmount);
  });

  it("a later perfect result earns its badge without awarding the quiz coin grant twice", async () => {
    const child = await createKid("parentA", "Later Perfect Reader");
    await verify(child.id);
    const imperfect = {
      quizId: lateQuiz.quizId,
      answers: [lateQuiz.answers[0], lateQuiz.wrong[1]],
      durationSec: 20,
    };
    const first = QuizAttemptResult.parse((await submit(child.id, imperfect)).json());
    expect(first).toMatchObject({
      scorePercent: 50,
      passed: true,
      coinsEarned: coinAmount,
      pointsEarned: 10,
    });
    expect(first.newBadges.some((badge) => badge.id === perfectBadgeId)).toBe(false);
    const input = { quizId: lateQuiz.quizId, answers: lateQuiz.answers, durationSec: 21 };
    const second = QuizAttemptResult.parse((await submit(child.id, input)).json());
    expect(second).toMatchObject({ scorePercent: 100, coinsEarned: 0, pointsEarned: 0 });
    expect(second.newBadges.some((badge) => badge.id === perfectBadgeId)).toBe(true);
    const replay = QuizAttemptResult.parse((await submit(child.id, input)).json());
    expect({ ...replay, newBadges: replay.newBadges.map((badge) => badge.id) }).toEqual({
      ...second,
      newBadges: second.newBadges.map((badge) => badge.id),
    });
    expect(await balance(child.id)).toBe(coinAmount);
  });

  it("returns paginated parent-owned summaries and rejects another parent's history", async () => {
    const response = await request({
      method: "GET",
      url: `/api/v1/kids/${kidA.id}/quiz-attempts?page=1&perPage=1`,
      headers: auth(),
    });
    expect(response.statusCode).toBe(200);
    const result = listResponse(QuizAttemptSummary).parse(response.json());
    expect(result.data).toHaveLength(1);
    expect(result.meta.total).toBe(3);
    expect(result.meta.totalPages).toBe(3);
    expect(response.body).not.toMatch(/answers|correctCount|is_correct|isCorrect/);
    error(
      await request({
        method: "GET",
        url: `/api/v1/kids/${kidA.id}/quiz-attempts`,
        headers: auth("parentB"),
      }),
      404,
      "NOT_FOUND",
    );
    error(
      await request({
        method: "GET",
        url: `/api/v1/kids/${kidA.id}/quiz-attempts?perPage=101`,
        headers: auth(),
      }),
      400,
      "VALIDATION_ERROR",
    );
  });

  it("does not grade an unpublished quiz and transaction rollback leaves no attempt or coin changes", async () => {
    const other = await seedQuiz("draft");
    await database.db.update(books).set({ status: "draft" }).where(eq(books.id, other.bookId));
    error(
      await submit(kidA.id, { quizId: other.quizId, answers: other.answers, durationSec: 30 }),
      404,
      "NOT_FOUND",
    );
    const [countBefore] = await database.db
      .select({ value: count() })
      .from(quizAttempts)
      .where(eq(quizAttempts.kidId, kidA.id));
    const balanceBefore = await balance(kidA.id);
    const rules = await seedQuiz("overflow");
    await database.db.update(kids).set({ coinsBalance: 2_147_483_647 }).where(eq(kids.id, kidA.id));
    if (coinAmount > 0)
      error(
        await submit(kidA.id, { quizId: rules.quizId, answers: rules.answers, durationSec: 30 }),
        409,
        "CONFLICT",
      );
    const [countAfter] = await database.db
      .select({ value: count() })
      .from(quizAttempts)
      .where(eq(quizAttempts.kidId, kidA.id));
    if (coinAmount > 0) expect(countAfter.value).toBe(countBefore.value);
    await database.db.update(kids).set({ coinsBalance: balanceBefore }).where(eq(kids.id, kidA.id));
  });

  it("persists zero-coin grants across later setting changes without modifying shared rules", async () => {
    if (!app) throw new Error("Quiz application unavailable");
    const action = `synthetic-zero-${fixture.runId}`;
    const [setting] = await database.db
      .insert(coinSettings)
      .values({ action, amount: 0, description: "Synthetic isolated reward rule" })
      .returning();
    ownedSettingIds.push(setting.id);
    const rewards = app.get(RewardsService);
    const reference = { reason: "synthetic_zero", refType: "synthetic", refId: quiz.quizId };
    const before = await balance(kidA.id);
    const first = await database.db.transaction((tx) =>
      rewards.grant(tx, kidA.id, { ...reference, action, metrics: {} }),
    );
    expect(first).toEqual({ coinsEarned: 0, newBadges: [], granted: true });
    await database.db
      .update(coinSettings)
      .set({ amount: 99 })
      .where(eq(coinSettings.id, setting.id));
    const repeat = await database.db.transaction((tx) =>
      rewards.grant(tx, kidA.id, { ...reference, action, metrics: {} }),
    );
    expect(repeat).toEqual({ coinsEarned: 0, newBadges: [], granted: false });
    const historical = await database.db.transaction((tx) =>
      rewards.readByRef(tx, kidA.id, reference),
    );
    expect(historical).toEqual(first);
    expect(await balance(kidA.id)).toBe(before);
  });
});
