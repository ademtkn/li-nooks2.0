import { randomUUID } from "node:crypto";
import { rm } from "node:fs/promises";
import { resolve } from "node:path";
import {
  ApiError,
  ClassRoom,
  ExportJob,
  LoginResponse,
  ReportRequest,
  ReportResult,
  type Role,
  listResponse,
} from "@linooks/contracts";
import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { argon2id, hash } from "argon2";
import { Queue } from "bullmq";
import { eq, inArray } from "drizzle-orm";
import type { InjectOptions } from "fastify";
import { DatabaseService } from "../src/database/database.service";
import {
  auditLogs,
  books,
  classKids,
  classes,
  coinTransactions,
  deputyProfiles,
  kids,
  languages,
  levels,
  quizAttempts,
  quizzes,
  readingLogs,
  reportExports,
  schools,
  teacherProfiles,
  users,
} from "../src/database/schema";
import { RedisService } from "../src/infrastructure/redis.service";
import { MediaService } from "../src/modules/media/media.service";
import {
  REPORT_EXPORT_QUEUE,
  ReportsExportsService,
} from "../src/modules/reports/reports-exports.service";

describe("Reports HTTP integration (real scoped PostgreSQL aggregates + BullMQ CSV)", () => {
  let app: NestFastifyApplication;
  let database: DatabaseService;
  let media: MediaService;
  let exportQueue: Queue;
  const run = randomUUID();
  const directory = resolve(__dirname, "../.runtime/test-reports", run);
  const password = `synthetic-${run}`;
  const sessions = new Map<string, LoginResponse>();
  const userIds: string[] = [];
  const schoolIds: number[] = [];
  const classIds: number[] = [];
  const teacherIds: number[] = [];
  const kidIds: number[] = [];
  const bookIds: number[] = [];
  const quizIds: number[] = [];
  const exportIds: string[] = [];
  const envKeys = ["RATE_LIMIT_MAX", "RATE_LIMIT_AUTH_MAX", "MEDIA_DIRECTORY", "MEDIA_STORAGE"];
  const previous = new Map(envKeys.map((key) => [key, process.env[key]]));
  const input = ReportRequest.parse({
    period: { preset: "custom", from: "2026-12-01T00:00:00Z", to: "2026-12-12T23:59:59Z" },
    metrics: [
      "books_read",
      "listen_minutes",
      "pages_read",
      "quizzes_taken",
      "avg_quiz_score",
      "coins_earned",
      "active_kids",
    ],
  });
  const request = (options: InjectOptions) =>
    app.inject({ remoteAddress: "198.51.100.240", ...options });
  const auth = (account = "teacher") => ({
    authorization: `Bearer ${sessions.get(account)?.accessToken}`,
  });
  const generate = (account = "teacher", payload: unknown = input) =>
    request({
      method: "POST",
      url: "/api/v1/reports",
      headers: auth(account),
      payload: payload as InjectOptions["payload"],
    });
  function error(response: Awaited<ReturnType<typeof request>>, status: number, code: string) {
    expect(response.statusCode).toBe(status);
    expect(ApiError.parse(response.json()).error.code).toBe(code);
    expect(response.body).not.toMatch(/passwordHash|pinHash|answers|is_correct/);
  }
  beforeAll(async () => {
    process.env.RATE_LIMIT_MAX = "10000";
    process.env.RATE_LIMIT_AUTH_MAX = "1000";
    process.env.MEDIA_STORAGE = "local";
    process.env.MEDIA_DIRECTORY = directory;
    const { createApplication } = await import("../src/application");
    app = await createApplication({ logger: false });
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
    database = app.get(DatabaseService);
    media = app.get(MediaService);
    exportQueue = new Queue(REPORT_EXPORT_QUEUE, {
      connection: app.get(RedisService).client,
      prefix: process.env.JOB_QUEUE_PREFIX ?? "linooks",
    });
    const passwordHash = await hash(password, { type: argon2id });
    const accounts: Record<string, string> = {};
    for (const [name, role] of [
      ["teacher", "teacher"],
      ["otherTeacher", "teacher"],
      ["deputy", "deputy"],
      ["otherDeputy", "deputy"],
      ["parent", "parent"],
      ["admin", "admin"],
      ["profileless", "teacher"],
    ] as [string, Role][]) {
      const [user] = await database.db
        .insert(users)
        .values({
          username: `reports-${run.slice(0, 8)}-${name}`,
          role,
          passwordHash,
          locale: "en",
        })
        .returning();
      userIds.push(user.id);
      accounts[name] = user.id;
      const response = await request({
        method: "POST",
        url: "/api/v1/auth/login",
        payload: { username: user.username, password },
      });
      expect(response.statusCode).toBe(200);
      sessions.set(name, LoginResponse.parse(response.json()));
    }
    await database.db
      .insert(languages)
      .values({ code: "en", name: "English" })
      .onConflictDoNothing();
    await database.db
      .insert(levels)
      .values({ code: "L1", title: "L1", minAge: 2, maxAge: 5 })
      .onConflictDoNothing();
    const [language] = await database.db.select().from(languages).where(eq(languages.code, "en"));
    const [level] = await database.db.select().from(levels).where(eq(levels.code, "L1"));
    const schoolRows = await database.db
      .insert(schools)
      .values(
        ["A", "B"].map((label) => ({
          name: `Synthetic Report School ${label} ${run}`,
          country: "KG",
          locales: ["en" as const],
        })),
      )
      .returning();
    schoolIds.push(...schoolRows.map((row) => row.id));
    for (const [index, name] of ["teacher", "otherTeacher"].entries()) {
      const [profile] = await database.db
        .insert(teacherProfiles)
        .values({
          userId: accounts[name],
          schoolId: schoolIds[0],
          name: `Synthetic Teacher ${index}`,
        })
        .returning();
      teacherIds.push(profile.id);
    }
    await database.db.insert(deputyProfiles).values([
      { userId: accounts.deputy, schoolId: schoolIds[0], name: "Synthetic Deputy A" },
      { userId: accounts.otherDeputy, schoolId: schoolIds[1], name: "Synthetic Deputy B" },
    ]);
    for (let index = 0; index < 3; index++) {
      const [row] = await database.db
        .insert(classes)
        .values({
          schoolId: schoolIds[index === 2 ? 1 : 0],
          teacherId: index < 2 ? teacherIds[index] : null,
          name: `Synthetic Reports Class ${index}`,
          classCode: `${run.slice(0, 7)}${index}`,
          languageId: language.id,
        })
        .returning();
      classIds.push(row.id);
      const [kid] = await database.db
        .insert(kids)
        .values({
          parentId: accounts.parent,
          name: `Synthetic Report Reader ${index}`,
          birthYear: 2020,
          levelId: level.id,
          pinHash: passwordHash,
          coinsBalance: [7, 3, 999][index],
        })
        .returning();
      kidIds.push(kid.id);
      await database.db.insert(classKids).values({ classId: row.id, kidId: kid.id });
    }
    const [book] = await database.db
      .insert(books)
      .values({
        title: `Synthetic Reports Book ${run}`,
        slug: `reports-${run}`,
        languageId: language.id,
        levelId: level.id,
        ageRating: "6-8",
      })
      .returning();
    bookIds.push(book.id);
    const at = new Date("2026-12-11T10:00:00Z");
    const logRows = await database.db
      .insert(readingLogs)
      .values(
        kidIds.map((kidId, index) => ({
          kidId,
          bookId: book.id,
          classId: classIds[index],
          mode: "read" as const,
          source: "web" as const,
          pagesRead: [3, 6, 99][index],
          secondsSpent: 30,
          completed: true,
          startedAt: at,
          finishedAt: at,
          updatedAt: at,
        })),
      )
      .returning();
    await database.db.insert(readingLogs).values({
      kidId: kidIds[0],
      bookId: book.id,
      classId: classIds[0],
      mode: "listen",
      source: "web",
      pagesRead: 2,
      secondsSpent: 125,
      completed: false,
      startedAt: new Date("2026-12-10T10:00:00Z"),
      updatedAt: new Date("2026-12-10T10:00:00Z"),
    });
    const [quiz] = await database.db
      .insert(quizzes)
      .values({ bookId: book.id, creatorId: accounts.admin, title: "Synthetic Reports Quiz" })
      .returning();
    quizIds.push(quiz.id);
    await database.db.insert(quizAttempts).values(
      [
        [kidIds[0], 50],
        [kidIds[0], 100],
        [kidIds[1], 20],
        [kidIds[2], 0],
      ].map(([kidId, scorePercent]) => ({
        kidId,
        scorePercent,
        quizId: quiz.id,
        answers: [],
        passed: scorePercent >= 60,
        durationSec: 10,
        createdAt: at,
      })),
    );
    await database.db.insert(coinTransactions).values([
      ...kidIds.map((kidId, index) => ({
        kidId,
        action: "earn" as const,
        amount: [2, 3, 999][index],
        reason: "synthetic_reading",
        refType: "reading_log",
        refId: logRows[index].id,
        createdAt: at,
      })),
      {
        kidId: kidIds[0],
        action: "earn",
        amount: 5,
        reason: "synthetic_quiz",
        refType: "quiz",
        refId: quiz.id,
        createdAt: at,
      },
    ]);
  }, 30000);
  afterAll(async () => {
    if (database) {
      const jobs = userIds.length
        ? await database.db
            .select()
            .from(reportExports)
            .where(inArray(reportExports.ownerId, userIds))
        : [];
      for (const row of jobs) {
        const job = await exportQueue?.getJob(row.id);
        if (job && !(await job.isActive())) await job.remove();
        if (row.resultKey) await media.delete(row.resultKey);
      }
      if (userIds.length)
        await database.db.delete(reportExports).where(inArray(reportExports.ownerId, userIds));
      if (kidIds.length) {
        await database.db.delete(readingLogs).where(inArray(readingLogs.kidId, kidIds));
        await database.db.delete(kids).where(inArray(kids.id, kidIds));
      }
      if (quizIds.length) await database.db.delete(quizzes).where(inArray(quizzes.id, quizIds));
      if (bookIds.length) await database.db.delete(books).where(inArray(books.id, bookIds));
      if (classIds.length) await database.db.delete(classes).where(inArray(classes.id, classIds));
      if (userIds.length) {
        await database.db.delete(teacherProfiles).where(inArray(teacherProfiles.userId, userIds));
        await database.db.delete(deputyProfiles).where(inArray(deputyProfiles.userId, userIds));
        await database.db.delete(auditLogs).where(inArray(auditLogs.actorId, userIds));
        await database.db.delete(users).where(inArray(users.id, userIds));
      }
      if (schoolIds.length) await database.db.delete(schools).where(inArray(schools.id, schoolIds));
    }
    await exportQueue?.close();
    await app?.close();
    await rm(directory, { recursive: true, force: true });
    for (const [key, value] of previous) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  it("lists only authorized classes with real active enrollment counts and pagination", async () => {
    const teacher = await request({
      method: "GET",
      url: "/api/v1/classes?perPage=1",
      headers: auth(),
    });
    expect(teacher.statusCode).toBe(200);
    const owned = listResponse(ClassRoom).parse(teacher.json());
    expect(owned.data).toHaveLength(1);
    expect(owned.data[0]).toMatchObject({ id: classIds[0], kidCount: 1, teacherId: teacherIds[0] });
    expect(owned.meta).toMatchObject({ total: 1, totalPages: 1 });
    expect(teacher.body).not.toMatch(/kidName|Synthetic Report Reader/);
    const deputy = listResponse(ClassRoom).parse(
      (
        await request({
          method: "GET",
          url: "/api/v1/classes?page=2&perPage=1",
          headers: auth("deputy"),
        })
      ).json(),
    );
    expect(deputy.meta).toMatchObject({ page: 2, total: 2, totalPages: 2 });
    expect(deputy.data[0]).toMatchObject({ id: classIds[1], kidCount: 1 });
    const other = listResponse(ClassRoom).parse(
      (
        await request({ method: "GET", url: "/api/v1/classes", headers: auth("otherDeputy") })
      ).json(),
    );
    expect(other.data.map((row) => row.id)).toEqual([classIds[2]]);
    error(
      await request({ method: "GET", url: "/api/v1/classes", headers: auth("parent") }),
      403,
      "FORBIDDEN",
    );
    error(
      await request({ method: "GET", url: "/api/v1/classes?perPage=101", headers: auth() }),
      400,
      "VALIDATION_ERROR",
    );
  });
  it("aggregates only the teacher's own class, with distinct kids and weighted quiz averages", async () => {
    const response = await generate();
    expect(response.statusCode).toBe(200);
    const report = ReportResult.parse(response.json());
    expect(report.totals).toEqual({
      books_read: 1,
      listen_minutes: 2,
      pages_read: 5,
      quizzes_taken: 2,
      avg_quiz_score: 75,
      coins_earned: 7,
      active_kids: 1,
    });
    expect(report.rows.map((row) => row.label)).toEqual(["2026-12-10", "2026-12-11"]);
    expect(response.body).not.toMatch(/Synthetic Report Reader|kidId|answers/);
  });
  it("aggregates the deputy's real school, without cross-school activity", async () => {
    const response = await generate("deputy");
    expect(response.statusCode).toBe(200);
    expect(ReportResult.parse(response.json()).totals).toEqual({
      books_read: 2,
      listen_minutes: 2,
      pages_read: 11,
      quizzes_taken: 3,
      avg_quiz_score: 56.67,
      coins_earned: 10,
      active_kids: 2,
    });
  });
  it("accepts authorized class/book/level/week filters and returns honest empty results", async () => {
    const filtered = await generate("deputy", {
      ...input,
      classId: classIds[1],
      schoolId: schoolIds[0],
      bookId: bookIds[0],
      levelCode: "L1",
      groupBy: "week",
    });
    expect(filtered.statusCode).toBe(200);
    expect(ReportResult.parse(filtered.json())).toMatchObject({
      rows: [{ label: "2026-12-07" }],
      totals: { books_read: 1, pages_read: 6, active_kids: 1 },
    });
    const empty = ReportResult.parse(
      (await generate("teacher", { ...input, levelCode: "L12" })).json(),
    );
    expect(empty.rows).toEqual([]);
    expect(Object.values(empty.totals).every((value) => value === 0)).toBe(true);
  });
  it("explicitly rejects parents, missing profiles, forged classes and other schools", async () => {
    error(
      await request({ method: "POST", url: "/api/v1/reports", payload: input }),
      401,
      "UNAUTHENTICATED",
    );
    error(await generate("parent"), 403, "FORBIDDEN");
    error(await generate("profileless"), 403, "FORBIDDEN");
    error(await generate("teacher", { ...input, classId: classIds[1] }), 403, "FORBIDDEN");
    error(await generate("teacher", { ...input, schoolId: schoolIds[1] }), 403, "FORBIDDEN");
    error(await generate("deputy", { ...input, classId: classIds[2] }), 403, "FORBIDDEN");
    error(await generate("deputy", { ...input, schoolId: schoolIds[1] }), 403, "FORBIDDEN");
  });
  it("validates request dates, metrics, IDs and export identifiers through ApiError", async () => {
    error(await generate("teacher", { ...input, metrics: [] }), 400, "VALIDATION_ERROR");
    error(await generate("teacher", { ...input, classId: 2147483648 }), 400, "VALIDATION_ERROR");
    error(
      await generate("teacher", { ...input, period: { preset: "custom" } }),
      400,
      "VALIDATION_ERROR",
    );
    error(
      await generate("teacher", {
        ...input,
        period: { preset: "custom", from: "2026-12-12T00:00:00Z", to: "2026-12-01T00:00:00Z" },
      }),
      400,
      "VALIDATION_ERROR",
    );
    error(
      await request({ method: "GET", url: "/api/v1/reports/exports/not-a-uuid", headers: auth() }),
      400,
      "VALIDATION_ERROR",
    );
    error(
      await request({
        method: "GET",
        url: `/api/v1/reports/exports/${randomUUID()}`,
        headers: auth(),
      }),
      404,
      "NOT_FOUND",
    );
  });
  it("exports in BullMQ, persists ownership/status, serves only signed aggregate CSV and rechecks scope", async () => {
    const response = await request({
      method: "POST",
      url: "/api/v1/reports/export",
      headers: auth(),
      payload: input,
    });
    expect(response.statusCode).toBe(202);
    let job = ExportJob.parse(response.json());
    exportIds.push(job.jobId);
    expect(job.status).toBe("queued");
    expect(job.downloadUrl).toBeNull();
    error(
      await request({
        method: "GET",
        url: `/api/v1/reports/exports/${job.jobId}`,
        headers: auth("deputy"),
      }),
      403,
      "FORBIDDEN",
    );
    error(
      await request({
        method: "POST",
        url: "/api/v1/reports/export",
        headers: auth("parent"),
        payload: input,
      }),
      403,
      "FORBIDDEN",
    );
    for (let index = 0; index < 100 && ["queued", "processing"].includes(job.status); index++) {
      await new Promise((done) => setTimeout(done, 50));
      const status = await request({
        method: "GET",
        url: `/api/v1/reports/exports/${job.jobId}`,
        headers: auth(),
      });
      expect(status.statusCode).toBe(200);
      job = ExportJob.parse(status.json());
    }
    expect(job.status).toBe("ready");
    expect(job.downloadUrl).toMatch(/\.csv\?expires=\d+&signature=/);
    const url = new URL(job.downloadUrl as string);
    const csv = await request({ method: "GET", url: `${url.pathname}${url.search}` });
    expect(csv.statusCode).toBe(200);
    expect(csv.headers["content-type"]).toMatch(/^text\/csv/);
    expect(csv.body).toContain('"total","1","2","5","2","75","7","1"');
    expect(csv.body).not.toMatch(/Synthetic Report Reader|kidId|password/);
    error(await request({ method: "GET", url: url.pathname }), 403, "FORBIDDEN");
    await database.db
      .update(classes)
      .set({ teacherId: teacherIds[1] })
      .where(eq(classes.id, classIds[0]));
    error(
      await request({
        method: "GET",
        url: `/api/v1/reports/exports/${job.jobId}`,
        headers: auth(),
      }),
      403,
      "FORBIDDEN",
    );
    await database.db
      .update(classes)
      .set({ teacherId: teacherIds[0] })
      .where(eq(classes.id, classIds[0]));
    const [stored] = await database.db
      .select()
      .from(reportExports)
      .where(eq(reportExports.id, job.jobId));
    expect(stored.status).toBe("ready");
    expect(stored.resultKey).not.toContain("?");
    expect(stored.scopeClassIds).toEqual([classIds[0]]);
  });
  it("recovers durable queued intents after the Redis enqueue gap without inventing activity", async () => {
    const session = sessions.get("teacher");
    if (!session) throw new Error("Synthetic teacher session missing");
    const [stored] = await database.db
      .insert(reportExports)
      .values({
        ownerId: session.user.id,
        request: { ...input, levelCode: "L12" },
        scopeClassIds: [classIds[0]],
        status: "queued",
      })
      .returning();
    exportIds.push(stored.id);
    const service = app.get(ReportsExportsService) as unknown as { recover(): Promise<void> };
    await service.recover();
    let job = ExportJob.parse(
      (
        await request({
          method: "GET",
          url: `/api/v1/reports/exports/${stored.id}`,
          headers: auth(),
        })
      ).json(),
    );
    for (let index = 0; index < 100 && ["queued", "processing"].includes(job.status); index++) {
      await new Promise((done) => setTimeout(done, 50));
      job = ExportJob.parse(
        (
          await request({
            method: "GET",
            url: `/api/v1/reports/exports/${stored.id}`,
            headers: auth(),
          })
        ).json(),
      );
    }
    expect(job.status).toBe("ready");
    const url = new URL(job.downloadUrl as string);
    const csv = await request({ method: "GET", url: `${url.pathname}${url.search}` });
    expect(csv.statusCode).toBe(200);
    expect(csv.body).toContain('"total","0","0","0","0","0","0","0"');
  });
});
