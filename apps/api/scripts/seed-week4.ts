import { copyFile, mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { and, eq, sql } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import {
  badges,
  coinSettings,
  quizChoices,
  quizQuestions,
  quizzes,
  storeItems,
} from "../src/database/schema";
import { avatarCatalog } from "../src/modules/store/avatar-catalog";

export async function seedAvatars<T extends Record<string, unknown>>(
  database: PostgresJsDatabase<T>,
  mediaDirectory: string,
) {
  return database.transaction(async (db) => {
    await db.execute(sql`SELECT pg_advisory_xact_lock(hashtext('linooks:synthetic-content-seed'))`);
    await mkdir(mediaDirectory, { recursive: true, mode: 0o700 });
    const source = resolve(__dirname, "../../../assets");
    for (const asset of avatarCatalog)
      await copyFile(resolve(source, asset.imageKey), resolve(mediaDirectory, asset.privateKey));
    for (const asset of avatarCatalog) {
      const [existing] = await db
        .select()
        .from(storeItems)
        .where(eq(storeItems.imageKey, asset.privateKey))
        .limit(1);
      if (!existing)
        await db.insert(storeItems).values({
          kind: "avatar",
          name: asset.name,
          imageKey: asset.privateKey,
          price: asset.price,
        });
    }
  });
}

/** Repeatable synthetic quiz graphs keep question/choice IDs stable across seed reruns. */
export async function seedWeek4<T extends Record<string, unknown>>(
  database: PostgresJsDatabase<T>,
  parentId: string,
  bookIds: number[],
  mediaDirectory: string,
) {
  return database.transaction(async (db) => {
    await db.execute(sql`SELECT pg_advisory_xact_lock(hashtext('linooks:synthetic-content-seed'))`);
    for (const setting of [
      {
        action: "reading_complete",
        amount: 2,
        description: "Local development: completed reading",
      },
      { action: "quiz_pass", amount: 5, description: "Local development: first quiz pass" },
    ])
      await db.insert(coinSettings).values(setting).onConflictDoNothing();
    for (const metric of ["books_read", "quizzes_passed", "perfect_quizzes"]) {
      const iconKey = `badge-${metric.replace(/_/g, "-")}.svg`;
      await writeFile(
        resolve(mediaDirectory, iconKey),
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><circle cx="48" cy="48" r="44" fill="#FFC83D"/><path d="m48 19 9 19 21 3-15 15 4 21-19-10-19 10 4-21-15-15 21-3Z" fill="#174D73"/></svg>',
        { mode: 0o600 },
      );
      const [existing] = await db
        .select()
        .from(badges)
        .where(and(eq(badges.metric, metric), eq(badges.title, `Synthetic ${metric}`)))
        .limit(1);
      if (!existing)
        await db.insert(badges).values({
          title: `Synthetic ${metric}`,
          description: "Synthetic development achievement",
          iconKey,
          metric,
          targetValue: 1,
        });
    }
    for (const bookId of bookIds) {
      let [quiz] = await db
        .select()
        .from(quizzes)
        .where(and(eq(quizzes.bookId, bookId), eq(quizzes.title, "Friends of the Cloud — quiz")))
        .limit(1);
      if (!quiz)
        [quiz] = await db
          .insert(quizzes)
          .values({
            bookId,
            creatorId: parentId,
            title: "Friends of the Cloud — quiz",
            points: 10,
            passingScore: 50,
          })
          .returning();
      const graph = [
        {
          type: "multiple_choice" as const,
          text: "What did the friends plant?",
          choices: ["A seed", "A stone", "A shell", "A toy"],
        },
        {
          type: "true_false" as const,
          text: "The cloud shared rain with the seed.",
          choices: ["True", "False"],
        },
      ];
      for (const [index, entry] of graph.entries()) {
        let [question] = await db
          .select()
          .from(quizQuestions)
          .where(and(eq(quizQuestions.quizId, quiz.id), eq(quizQuestions.position, index + 1)))
          .limit(1);
        if (!question)
          [question] = await db
            .insert(quizQuestions)
            .values({ quizId: quiz.id, position: index + 1, type: entry.type, text: entry.text })
            .returning();
        for (const [position, text] of entry.choices.entries())
          await db
            .insert(quizChoices)
            .values({
              questionId: question.id,
              position: position + 1,
              text,
              isCorrect: position === 0,
            })
            .onConflictDoNothing();
      }
    }
  });
}
