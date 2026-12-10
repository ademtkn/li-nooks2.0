import "dotenv/config";
import { randomInt, randomUUID } from "node:crypto";
import { argon2id, hash } from "argon2";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/database/schema";

describe("PostgreSQL content and child data invariants", () => {
  const parentId = randomUUID();
  let client: ReturnType<typeof postgres> | undefined;
  let db: ReturnType<typeof drizzle<typeof schema>>;
  let bookId: number | undefined;
  let kidId: number | undefined;
  let languageId: number | undefined;
  let levelId: number | undefined;
  let createdLanguage = false;
  let createdLevel = false;
  let pinHash: string;

  beforeAll(async () => {
    if (!process.env.DATABASE_URL)
      throw new Error("DATABASE_URL is required for integration tests");
    client = postgres(process.env.DATABASE_URL, { max: 1, connection: { timezone: "UTC" } });
    db = drizzle(client, { schema });
    const passwordHash = await hash(randomUUID(), { type: argon2id });
    pinHash = await hash(String(randomInt(1_000, 10_000)), { type: argon2id });
    await db.insert(schema.users).values({
      id: parentId,
      role: "parent",
      username: `constraint-${parentId}`,
      passwordHash,
    });
    const [language] = await db
      .insert(schema.languages)
      .values({ code: "en", name: "English" })
      .onConflictDoNothing()
      .returning();
    createdLanguage = Boolean(language);
    languageId =
      language?.id ??
      (await db.select().from(schema.languages).where(eq(schema.languages.code, "en")))[0].id;
    const [level] = await db
      .insert(schema.levels)
      .values({ code: "L12", title: "Synthetic level", minAge: 2, maxAge: 16 })
      .onConflictDoNothing()
      .returning();
    createdLevel = Boolean(level);
    levelId =
      level?.id ??
      (await db.select().from(schema.levels).where(eq(schema.levels.code, "L12")))[0].id;
    const [book] = await db
      .insert(schema.books)
      .values({
        title: "Synthetic constraint book",
        slug: `constraint-${randomUUID()}`,
        languageId,
        levelId,
        ageRating: "6-8",
      })
      .returning();
    bookId = book.id;
    const [kid] = await db
      .insert(schema.kids)
      .values({
        parentId,
        name: "Synthetic constraint reader",
        birthYear: 2018,
        levelId,
        pinHash,
      })
      .returning();
    kidId = kid.id;
    await db
      .insert(schema.bookPages)
      .values({ bookId, position: 1, imageKey: "synthetic-constraint.svg" });
    await db.insert(schema.bookRevisions).values({ bookId, version: 1, snapshot: {} });
  });

  afterAll(async () => {
    if (!client) return;
    try {
      if (kidId) await db.delete(schema.kids).where(eq(schema.kids.id, kidId));
      if (bookId) await db.delete(schema.books).where(eq(schema.books.id, bookId));
      await db.delete(schema.users).where(eq(schema.users.id, parentId));
      if (createdLevel && levelId)
        await db.delete(schema.levels).where(eq(schema.levels.id, levelId));
      if (createdLanguage && languageId)
        await db.delete(schema.languages).where(eq(schema.languages.id, languageId));
    } finally {
      await client.end({ timeout: 5 });
    }
  });

  it("rejects a plaintext PIN even if an application validation step is bypassed", async () => {
    await expect(
      db.insert(schema.kids).values({
        parentId,
        name: "Synthetic invalid PIN",
        birthYear: 2018,
        levelId: levelId as number,
        pinHash: "1234",
      }),
    ).rejects.toMatchObject({ code: "23514" });
  });

  it("rejects a negative balance without changing the existing balance", async () => {
    await expect(
      db
        .update(schema.kids)
        .set({ coinsBalance: -1 })
        .where(eq(schema.kids.id, kidId as number)),
    ).rejects.toMatchObject({ code: "23514" });
    const [kid] = await db
      .select()
      .from(schema.kids)
      .where(eq(schema.kids.id, kidId as number));
    expect(kid.coinsBalance).toBe(0);
  });

  it("prevents two pages from occupying the same book position", async () => {
    await expect(
      db
        .insert(schema.bookPages)
        .values({ bookId: bookId as number, position: 1, imageKey: "another-synthetic.svg" }),
    ).rejects.toMatchObject({ code: "23505" });
  });

  it("prevents two revisions from claiming the same version", async () => {
    await expect(
      db
        .insert(schema.bookRevisions)
        .values({ bookId: bookId as number, version: 1, snapshot: { changed: true } }),
    ).rejects.toMatchObject({ code: "23505" });
  });

  it("rejects a page that points to a nonexistent book", async () => {
    await expect(
      db
        .insert(schema.bookPages)
        .values({ bookId: -1, position: 1, imageKey: "synthetic-constraint.svg" }),
    ).rejects.toMatchObject({ code: "23503" });
  });

  it("permits an empty draft and blocks publishing until cover and page count are present", async () => {
    const [draft] = await db
      .select()
      .from(schema.books)
      .where(eq(schema.books.id, bookId as number));
    expect(draft.status).toBe("draft");
    expect(draft.coverKey).toBeNull();
    expect(draft.pageCount).toBe(0);
    await expect(
      db.update(schema.books).set({ status: "published" }).where(eq(schema.books.id, draft.id)),
    ).rejects.toMatchObject({ code: "23514" });
    try {
      const [published] = await db
        .update(schema.books)
        .set({ status: "published", coverKey: "synthetic-cover.svg", pageCount: 1 })
        .where(eq(schema.books.id, draft.id))
        .returning();
      expect(published.status).toBe("published");
    } finally {
      await db
        .update(schema.books)
        .set({ status: "draft", coverKey: null, pageCount: 0 })
        .where(eq(schema.books.id, draft.id));
    }
  });

  it("rejects negative reading counters at the database boundary", async () => {
    for (const counters of [
      { pagesRead: -1, secondsSpent: 0 },
      { pagesRead: 0, secondsSpent: -1 },
    ]) {
      await expect(
        db.insert(schema.readingLogs).values({
          kidId: kidId as number,
          bookId: bookId as number,
          mode: "read",
          source: "web",
          ...counters,
        }),
      ).rejects.toMatchObject({ code: "23514" });
    }
  });

  it("rejects a language outside the shared contract enum", async () => {
    if (!client) throw new Error("PostgreSQL client unavailable");
    await expect(
      client`INSERT INTO languages (code, name) VALUES (${"unsupported"}, ${"Synthetic invalid language"})`,
    ).rejects.toMatchObject({ code: "22P02" });
  });
});
