import { randomUUID } from "node:crypto";
import type { BookUpsertRequest } from "@linooks/contracts";
import { argon2id, hash } from "argon2";
import { eq, inArray, like, or, sql } from "drizzle-orm";
import { DatabaseService } from "../src/database/database.service";
import {
  type UserRecord,
  auditLogs,
  authors,
  badgeAwards,
  badges,
  bookPages,
  books,
  categories,
  homeSectionBooks,
  homeSections,
  jobOutbox,
  kids,
  languages,
  levels,
  quizAttempts,
  quizChoices,
  quizQuestions,
  quizzes,
  readingLogs,
  storeItems,
  topics,
  users,
  videos,
  words,
} from "../src/database/schema";
import { QueueService } from "../src/infrastructure/queue.service";
import { MediaService } from "../src/modules/media/media.service";

export const CONTENT_TEST_IP = "198.51.100.246";
export const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jB1kAAAAASUVORK5CYII=",
  "base64",
);
/** Synthetic transport fixtures; no recorded speech or children's media. */
export const MP3 = Buffer.concat([Buffer.from([0xff, 0xfb, 0x90, 0x64]), Buffer.alloc(413)]);
export const MP4 = Buffer.from("000000186674797069736f6d0000020069736f6d6d703431", "hex");

export function pageMultipart(position: number, audio = false, invalidImage = false) {
  const boundary = `linooks-${randomUUID()}`;
  const parts = [
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="metadata"\r\n\r\n${JSON.stringify({ position, text: `Synthetic page ${position}`, audioDurationMs: audio ? 27 : null, highlightMarks: null })}\r\n`,
    ),
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="image"; filename="synthetic.png"\r\nContent-Type: image/png\r\n\r\n`,
    ),
    invalidImage ? Buffer.from("synthetic invalid image") : PNG,
    Buffer.from("\r\n"),
  ];
  if (audio)
    parts.push(
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="audio"; filename="synthetic.mp3"\r\nContent-Type: audio/mpeg\r\n\r\n`,
      ),
      MP3,
      Buffer.from("\r\n"),
    );
  parts.push(Buffer.from(`--${boundary}--\r\n`));
  return {
    payload: Buffer.concat(parts),
    headers: { "content-type": `multipart/form-data; boundary=${boundary}` },
  };
}

type Account = "parentA" | "parentB" | "admin" | "teacher";

/** Owns only rows and objects created by this suite; stable language/level dictionaries are reused. */
export class ContentFixture {
  readonly runId = randomUUID();
  readonly prefix = `integration-content-${this.runId}`;
  readonly password = `synthetic-${randomUUID()}`;
  readonly accounts = new Map<Account, UserRecord>();
  readonly userIds: string[] = [];
  readonly bookIds: number[] = [];
  readonly kidIds: number[] = [];
  readonly mediaKeys = new Set<string>();
  readonly quizIds: number[] = [];
  readonly badgeIds: number[] = [];
  readonly categoryIds: number[] = [];
  readonly topicIds: number[] = [];
  readonly authorIds: number[] = [];
  readonly itemIds: number[] = [];
  readonly sectionIds: number[] = [];
  readonly videoIds: number[] = [];
  readonly wordIds: number[] = [];
  languageEn = 0;
  languageRu = 0;
  levelId = 0;
  secondLevelId = 0;
  coverKey = "";
  audioKey = "";
  videoKey = "";
  word = "";

  constructor(
    readonly database: DatabaseService,
    readonly media: MediaService,
  ) {}

  account(name: Account): UserRecord {
    const account = this.accounts.get(name);
    if (!account) throw new Error(`Missing synthetic account ${name}`);
    return account;
  }

  async seed(): Promise<void> {
    const db = this.database.db;
    const passwordHash = await hash(this.password, { type: argon2id });
    for (const name of ["parentA", "parentB", "admin", "teacher"] as const) {
      const id = randomUUID();
      this.userIds.push(id);
      const [account] = await db
        .insert(users)
        .values({
          id,
          role: name.startsWith("parent") ? "parent" : (name as "admin" | "teacher"),
          username: `${this.prefix}-${name}`,
          email: `${id}@example.test`,
          passwordHash,
          locale: "en",
        })
        .returning();
      this.accounts.set(name, account);
    }
    await db
      .insert(languages)
      .values([
        { code: "en", name: "English" },
        { code: "ru", name: "Русский" },
      ])
      .onConflictDoNothing();
    const languageRows = await db
      .select()
      .from(languages)
      .where(inArray(languages.code, ["en", "ru"]));
    this.languageEn = languageRows.find((row) => row.code === "en")?.id ?? 0;
    this.languageRu = languageRows.find((row) => row.code === "ru")?.id ?? 0;
    await db
      .insert(levels)
      .values([
        { code: "L1", title: "L1", minAge: 2, maxAge: 5 },
        { code: "L2", title: "L2", minAge: 6, maxAge: 8 },
      ])
      .onConflictDoNothing();
    const levelRows = await db
      .select()
      .from(levels)
      .where(inArray(levels.code, ["L1", "L2"]));
    this.levelId = levelRows.find((row) => row.code === "L1")?.id ?? 0;
    this.secondLevelId = levelRows.find((row) => row.code === "L2")?.id ?? 0;
    this.coverKey = await this.put(PNG, "image/png");
    this.audioKey = await this.put(MP3, "audio/mpeg");
    this.videoKey = await this.put(MP4, "video/mp4");
    const localized = { en: this.prefix, ru: this.prefix, ky: this.prefix };
    const [category] = await db
      .insert(categories)
      .values({ title: localized, iconUrl: this.coverKey, order: -2_147_483_000 })
      .returning({ id: categories.id });
    this.categoryIds.push(category.id);
    const [topic] = await db
      .insert(topics)
      .values({ title: localized })
      .returning({ id: topics.id });
    this.topicIds.push(topic.id);
    const [author] = await db
      .insert(authors)
      .values({ name: `${this.prefix} author` })
      .returning({ id: authors.id });
    this.authorIds.push(author.id);
    const items = await db
      .insert(storeItems)
      .values([
        { kind: "avatar", name: `${this.prefix} free avatar`, imageKey: this.coverKey, price: 0 },
        { kind: "avatar", name: `${this.prefix} paid avatar`, imageKey: this.coverKey, price: 20 },
      ])
      .returning({ id: storeItems.id });
    this.itemIds.push(...items.map((row) => row.id));
    const [section] = await db
      .insert(homeSections)
      .values({ type: "popular", title: this.prefix, order: 10000 })
      .returning({ id: homeSections.id });
    this.sectionIds.push(section.id);
    const [video] = await db
      .insert(videos)
      .values({
        title: this.prefix,
        thumbnailKey: this.coverKey,
        streamUrl: this.videoKey,
        durationSec: 1,
        ageRating: "6-8",
      })
      .returning({ id: videos.id });
    this.videoIds.push(video.id);
    this.word = `synthetic-${this.runId}`;
    const [word] = await db
      .insert(words)
      .values({
        word: this.word,
        definition: localized,
        imageUrl: this.coverKey,
        pronunciationUrl: this.audioKey,
        levelId: this.levelId,
      })
      .returning({ id: words.id });
    this.wordIds.push(word.id);
  }

  async put(buffer: Buffer, type: Parameters<MediaService["put"]>[1]): Promise<string> {
    const key = await this.media.put(buffer, type, "integration-content");
    this.mediaKeys.add(key);
    return key;
  }

  rememberUrl(url: string | null): void {
    if (url) this.mediaKeys.add(new URL(url).pathname.split("/").at(-1) ?? "");
  }

  metadata(languageId = this.languageEn, suffix = "English"): BookUpsertRequest {
    return {
      title: `${this.prefix} ${suffix}`,
      languageId,
      levelId: this.levelId,
      ageRating: "6-8",
      categoryIds: [...this.categoryIds],
      topicIds: [...this.topicIds],
      authorId: this.authorIds[0],
      publisher: null,
      year: 2026,
      description: {
        en: "Synthetic story",
        ru: "Синтетическая история",
        ky: "Ойдон чыгарылган окуя",
      },
      coverAssetKey: this.coverKey,
      seriesId: null,
      status: "draft",
    };
  }

  async seedQuiz(bookId: number, kidId: number): Promise<number> {
    const db = this.database.db;
    const [quiz] = await db
      .insert(quizzes)
      .values({
        bookId,
        creatorId: this.account("admin").id,
        title: this.prefix,
        points: 10,
        passingScore: 60,
      })
      .returning();
    this.quizIds.push(quiz.id);
    const [question] = await db
      .insert(quizQuestions)
      .values({
        quizId: quiz.id,
        position: 1,
        type: "multiple_choice",
        text: "Synthetic question",
        imageUrl: this.coverKey,
      })
      .returning();
    const choices = await db
      .insert(quizChoices)
      .values([
        { questionId: question.id, position: 1, text: "Synthetic answer", isCorrect: true },
        { questionId: question.id, position: 2, text: "Synthetic alternative", isCorrect: false },
      ])
      .returning();
    await db.insert(quizAttempts).values({
      quizId: quiz.id,
      kidId,
      answers: [{ questionId: question.id, choiceIds: [choices[0].id] }],
      scorePercent: 100,
      passed: true,
      coinsEarned: 0,
      durationSec: 5,
    });
    const [badge] = await db
      .insert(badges)
      .values({
        title: this.prefix,
        description: "Synthetic award fixture",
        iconKey: this.coverKey,
        metric: "fixture",
        targetValue: 1,
      })
      .returning();
    this.badgeIds.push(badge.id);
    await db.insert(badgeAwards).values({ kidId, badgeId: badge.id });
    return quiz.id;
  }

  async cleanup(queue: QueueService): Promise<void> {
    const db = this.database.db;
    // Also recover rows committed before a failing HTTP-response assertion could remember their IDs.
    const children = this.userIds.length
      ? await db.select({ id: kids.id }).from(kids).where(inArray(kids.parentId, this.userIds))
      : [];
    this.kidIds.push(...children.map((row) => row.id).filter((id) => !this.kidIds.includes(id)));
    const ownBooks = await db
      .select({ id: books.id })
      .from(books)
      .where(like(books.title, `${this.prefix}%`));
    this.bookIds.push(...ownBooks.map((row) => row.id).filter((id) => !this.bookIds.includes(id)));
    const kidIds = this.kidIds.map(String);
    const bookIds = this.bookIds.map(String);
    if (kidIds.length || bookIds.length) {
      await db
        .delete(jobOutbox)
        .where(
          or(
            kidIds.length
              ? inArray(sql<string>`${jobOutbox.payload}->>'kidId'`, kidIds)
              : sql`false`,
            bookIds.length
              ? inArray(sql<string>`${jobOutbox.payload}->>'bookId'`, bookIds)
              : sql`false`,
          ),
        );
    }
    const jobs = await queue.queue.getJobs(
      ["wait", "delayed", "active", "completed", "failed"],
      0,
      -1,
    );
    for (const job of jobs) {
      const data = job.data as { bookId?: number; kidId?: number; actorId?: string };
      if (
        (data.bookId !== undefined && this.bookIds.includes(data.bookId)) ||
        (data.kidId !== undefined && this.kidIds.includes(data.kidId)) ||
        (data.actorId !== undefined && this.userIds.includes(data.actorId))
      )
        await job.remove();
    }
    if (this.kidIds.length) {
      await db.delete(readingLogs).where(inArray(readingLogs.kidId, this.kidIds));
      await db.delete(quizAttempts).where(inArray(quizAttempts.kidId, this.kidIds));
      await db.delete(kids).where(inArray(kids.id, this.kidIds));
    }
    if (this.quizIds.length) await db.delete(quizzes).where(inArray(quizzes.id, this.quizIds));
    if (this.bookIds.length) {
      const pages = await db
        .select()
        .from(bookPages)
        .where(inArray(bookPages.bookId, this.bookIds));
      for (const page of pages) {
        this.mediaKeys.add(page.imageKey);
        if (page.audioKey) this.mediaKeys.add(page.audioKey);
      }
      await db.delete(books).where(inArray(books.id, this.bookIds));
    }
    if (this.badgeIds.length) await db.delete(badges).where(inArray(badges.id, this.badgeIds));
    if (this.sectionIds.length)
      await db.delete(homeSections).where(inArray(homeSections.id, this.sectionIds));
    if (this.videoIds.length) await db.delete(videos).where(inArray(videos.id, this.videoIds));
    if (this.wordIds.length) await db.delete(words).where(inArray(words.id, this.wordIds));
    if (this.itemIds.length)
      await db.delete(storeItems).where(inArray(storeItems.id, this.itemIds));
    if (this.categoryIds.length)
      await db.delete(categories).where(inArray(categories.id, this.categoryIds));
    if (this.topicIds.length) await db.delete(topics).where(inArray(topics.id, this.topicIds));
    if (this.authorIds.length) await db.delete(authors).where(inArray(authors.id, this.authorIds));
    await db
      .delete(auditLogs)
      .where(or(inArray(auditLogs.actorId, this.userIds), eq(auditLogs.ip, CONTENT_TEST_IP)));
    if (this.userIds.length) await db.delete(users).where(inArray(users.id, this.userIds));
    await Promise.all([...this.mediaKeys].filter(Boolean).map((key) => this.media.delete(key)));
  }
}
