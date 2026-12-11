import { createHash } from "node:crypto";
import { access } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { LoginRequest, SubmitQuizAttemptRequest, Uuid } from "@linooks/contracts";
import { argon2id, hash } from "argon2";
import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import {
  bookPages,
  books,
  classKids,
  classes,
  coupons,
  deputyProfiles,
  kids,
  languages,
  levels,
  plans,
  quizAttempts,
  quizChoices,
  quizQuestions,
  quizzes,
  readingLogs,
  schools,
  teacherProfiles,
  users,
} from "../src/database/schema";

export interface SeedWeek5Options {
  parentId: string;
  password: string;
  mediaDirectory?: string;
}

export interface SeedWeek5Result {
  schoolId: number;
  teacherUsername: string;
  deputyUsername: string;
  classId: number;
  ttsBookId: number;
  planIds: number[];
}

/** Development fixtures only: no payments, reward ledger entries or real learner activity. */
export async function seedWeek5<T extends Record<string, unknown>>(
  database: PostgresJsDatabase<T>,
  options: SeedWeek5Options,
): Promise<SeedWeek5Result> {
  if (process.env.NODE_ENV === "production")
    throw new Error("Development week 5 seed is disabled in production");
  const parentId = Uuid.parse(options.parentId);
  const password = LoginRequest.shape.password.parse(options.password);
  const apiDirectory = resolve(__dirname, "..");
  const mediaDirectory = resolve(options.mediaDirectory ?? resolve(apiDirectory, ".runtime/media"));
  if (!mediaDirectory.startsWith(`${apiDirectory}${sep}`))
    throw new Error("Development seed media must stay inside apps/api");

  return database.transaction(async (db) => {
    await db.execute(sql`SELECT pg_advisory_xact_lock(hashtext('linooks:synthetic-content-seed'))`);
    const [parent] = await db.select().from(users).where(eq(users.id, parentId));
    if (
      !parent ||
      parent.role !== "parent" ||
      parent.username !== "synthetic-parent" ||
      parent.email !== "synthetic@example.invalid"
    )
      throw new Error("Week 5 seed requires the isolated synthetic parent account");

    const accounts = new Map<"teacher" | "deputy", typeof users.$inferSelect>();
    for (const role of ["teacher", "deputy"] as const) {
      const username = `synthetic-${role}`;
      const email = `${username}@example.invalid`;
      let [account] = await db.select().from(users).where(eq(users.username, username)).limit(1);
      if (account && (account.email !== email || account.role !== role))
        throw new Error("Synthetic role username is already in use");
      if (!account) {
        [account] = await db.select().from(users).where(eq(users.email, email)).limit(1);
        if (account && account.role !== role)
          throw new Error("Synthetic role email is already in use");
      }
      if (!account) {
        const passwordHash = await hash(password, {
          type: argon2id,
          memoryCost: 65536,
          timeCost: 3,
          parallelism: 1,
        });
        [account] = await db
          .insert(users)
          .values({ username, email, role, locale: "en", passwordHash })
          .returning();
      }
      accounts.set(role, account);
    }
    const teacher = accounts.get("teacher");
    const deputy = accounts.get("deputy");
    if (!teacher || !deputy) throw new Error("Synthetic role accounts missing");
    let [teacherProfile] = await db
      .select()
      .from(teacherProfiles)
      .where(eq(teacherProfiles.userId, teacher.id));
    let [deputyProfile] = await db
      .select()
      .from(deputyProfiles)
      .where(eq(deputyProfiles.userId, deputy.id));
    if (teacherProfile && deputyProfile && teacherProfile.schoolId !== deputyProfile.schoolId)
      throw new Error("Synthetic role profiles belong to different schools");
    const profileSchoolId = teacherProfile?.schoolId ?? deputyProfile?.schoolId;
    let [school] = await db
      .select()
      .from(schools)
      .where(
        profileSchoolId === undefined
          ? eq(schools.name, "Synthetic Li-Nooks School")
          : eq(schools.id, profileSchoolId),
      )
      .orderBy(asc(schools.id))
      .limit(1);
    if (!school)
      [school] = await db
        .insert(schools)
        .values({ name: "Synthetic Li-Nooks School", country: "KG", locales: ["en", "ru", "ky"] })
        .returning();
    if (!teacherProfile)
      [teacherProfile] = await db
        .insert(teacherProfiles)
        .values({ userId: teacher.id, schoolId: school.id, name: "Synthetic Teacher" })
        .returning();
    if (!deputyProfile)
      [deputyProfile] = await db
        .insert(deputyProfiles)
        .values({ userId: deputy.id, schoolId: school.id, name: "Synthetic Deputy" })
        .returning();

    const [english] = await db.select().from(languages).where(eq(languages.code, "en"));
    const [level] = await db.select().from(levels).where(eq(levels.code, "L1"));
    if (!english || !level) throw new Error("Run the synthetic content seed before week 5");
    let [classroom] = await db.select().from(classes).where(eq(classes.classCode, "W5DEMO2A"));
    if (classroom && classroom.schoolId !== school.id)
      throw new Error("Synthetic class code is already in use by another school");
    if (!classroom)
      [classroom] = await db
        .insert(classes)
        .values({
          schoolId: school.id,
          teacherId: teacherProfile.id,
          name: "Synthetic Class 2A",
          grade: "2",
          classCode: "W5DEMO2A",
          languageId: english.id,
        })
        .returning();
    const readers = await db
      .select()
      .from(kids)
      .where(
        and(
          eq(kids.parentId, parent.id),
          inArray(kids.name, ["Synthetic Reader A", "Synthetic Reader B"]),
          eq(kids.status, "active"),
        ),
      )
      .orderBy(asc(kids.name), asc(kids.id));
    if (readers.length !== 2 || new Set(readers.map((kid) => kid.name)).size !== 2)
      throw new Error("Week 5 requires exactly the two isolated synthetic readers");
    for (const reader of readers) {
      await db
        .insert(classKids)
        .values({ classId: classroom.id, kidId: reader.id })
        .onConflictDoNothing();
      await db
        .update(kids)
        .set({ classCode: classroom.classCode, updatedAt: new Date() })
        .where(and(eq(kids.id, reader.id), eq(kids.parentId, parent.id), isNull(kids.classCode)));
    }

    const [sourceBook] = await db
      .select()
      .from(books)
      .where(eq(books.slug, "synthetic-cloud-friends-en"));
    if (!sourceBook?.coverKey) throw new Error("Synthetic English source cover is missing");
    const sourcePages = await db
      .select()
      .from(bookPages)
      .where(eq(bookPages.bookId, sourceBook.id))
      .orderBy(asc(bookPages.position))
      .limit(3);
    if (sourcePages.length !== 3) throw new Error("Synthetic English source pages are missing");
    for (const key of [sourceBook.coverKey, ...sourcePages.map((page) => page.imageKey)]) {
      if (!/^[a-z0-9][a-z0-9-]*\.(?:png|jpg|webp|svg)$/.test(key))
        throw new Error("Synthetic seed image key is not private media");
      await access(resolve(mediaDirectory, key));
    }

    // A single explicitly synthetic fixture fills reports without granting coins or emitting jobs.
    const reader = readers[0];
    const [existingReading] = await db
      .select({ id: readingLogs.id })
      .from(readingLogs)
      .where(
        and(
          eq(readingLogs.kidId, reader.id),
          eq(readingLogs.bookId, sourceBook.id),
          eq(readingLogs.classId, classroom.id),
          eq(readingLogs.mode, "read"),
          eq(readingLogs.source, "web"),
          eq(readingLogs.completed, true),
        ),
      )
      .limit(1);
    if (!existingReading) {
      const finishedAt = new Date();
      await db.insert(readingLogs).values({
        kidId: reader.id,
        bookId: sourceBook.id,
        classId: classroom.id,
        mode: "read",
        source: "web",
        pagesRead: sourceBook.pageCount,
        secondsSpent: 180,
        startedAt: new Date(finishedAt.getTime() - 180_000),
        finishedAt,
        completed: true,
      });
    }
    const [quiz] = await db
      .select()
      .from(quizzes)
      .where(
        and(
          eq(quizzes.bookId, sourceBook.id),
          eq(quizzes.creatorId, parent.id),
          eq(quizzes.title, "Friends of the Cloud — quiz"),
        ),
      )
      .orderBy(asc(quizzes.id))
      .limit(1);
    if (quiz) {
      const questions = await db
        .select()
        .from(quizQuestions)
        .where(eq(quizQuestions.quizId, quiz.id))
        .orderBy(asc(quizQuestions.position));
      if (questions.length && questions.length <= 20) {
        const correctChoices = await db
          .select()
          .from(quizChoices)
          .where(
            and(
              inArray(
                quizChoices.questionId,
                questions.map((question) => question.id),
              ),
              eq(quizChoices.isCorrect, true),
            ),
          );
        const answers = questions.map((question) => ({
          questionId: question.id,
          choiceIds: correctChoices
            .filter((choice) => choice.questionId === question.id)
            .map((choice) => choice.id),
        }));
        if (answers.every((answer) => answer.choiceIds.length)) {
          const input = SubmitQuizAttemptRequest.parse({
            quizId: quiz.id,
            answers,
            durationSec: 30,
          });
          await db
            .insert(quizAttempts)
            .values({
              quizId: quiz.id,
              kidId: reader.id,
              answers: input.answers,
              scorePercent: 100,
              passed: true,
              coinsEarned: 0,
              correctCount: questions.length,
              totalQuestions: questions.length,
              pointsEarned: quiz.points,
              idempotencyKey: "seed-week5-synthetic-report-v1",
              requestHash: createHash("sha256").update(JSON.stringify(input)).digest("hex"),
              durationSec: input.durationSec,
            })
            .onConflictDoNothing();
        }
      }
    }

    const planIds: number[] = [];
    for (const tier of ["individual", "class", "school"] as const) {
      const name = `Synthetic demo ${tier} (KGS)`;
      let [plan] = await db
        .select()
        .from(plans)
        .where(and(eq(plans.name, name), eq(plans.tier, tier)))
        .orderBy(asc(plans.id))
        .limit(1);
      if (!plan)
        [plan] = await db
          .insert(plans)
          .values({
            name,
            tier,
            price: "1.00",
            currency: "KGS",
            durationDays: 30,
            features: [
              "Synthetic development plan; 1 KGS is a placeholder, not an offered live price",
            ],
            status: "active",
          })
          .returning();
      planIds.push(plan.id);
    }
    // Public development coupon: there is deliberately no subscription until a mock flow grants one.
    const [existingCoupon] = await db.select().from(coupons).where(eq(coupons.code, "W5DEMOFREE"));
    if (!existingCoupon)
      await db.insert(coupons).values({
        code: "W5DEMOFREE",
        planId: planIds[0],
        discountPercent: 100,
        validUntil: new Date("2030-12-31T23:59:59Z"),
        maxRedemptions: 20,
      });

    let [ttsBook] = await db.select().from(books).where(eq(books.slug, "synthetic-week5-tts-stub"));
    const createTtsPages = !ttsBook;
    if (!ttsBook)
      [ttsBook] = await db
        .insert(books)
        .values({
          title: "[TTS STUB] Synthetic narration",
          slug: "synthetic-week5-tts-stub",
          languageId: english.id,
          levelId: level.id,
          ageRating: "6-8",
          coverKey: sourceBook.coverKey,
          description: {
            en: "Development test-tone fixture only. No narration or provider synthesis.",
          },
          pageCount: 3,
          status: "draft",
        })
        .returning();
    const pageTexts = [
      "Synthetic test page one. The owl opens a book.",
      "Synthetic test page two. The cloud shares a story.",
      "Synthetic test page three. This fixture produces a tone, not narration.",
    ];
    // A later editor may remove/reorder pages or publish the fixture; reruns must preserve it.
    if (createTtsPages)
      for (const [index, page] of sourcePages.entries())
        await db
          .insert(bookPages)
          .values({
            bookId: ttsBook.id,
            position: index + 1,
            imageKey: page.imageKey,
            text: pageTexts[index],
          })
          .onConflictDoNothing();

    return {
      schoolId: school.id,
      teacherUsername: teacher.username,
      deputyUsername: deputy.username,
      classId: classroom.id,
      ttsBookId: ttsBook.id,
      planIds,
    };
  });
}
