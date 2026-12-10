import { randomUUID } from "node:crypto";
import {
  BookPage,
  BookRevision,
  type BookUpsertRequest,
  ExportJob,
  type ListResponse,
  type Pagination,
} from "@linooks/contracts";
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { and, count, desc, eq, inArray, sql } from "drizzle-orm";
import { DatabaseService } from "../../database/database.service";
import {
  authors,
  bookCategories,
  bookPages,
  bookRevisions,
  bookTopics,
  books,
  categories,
  languages,
  levels,
  publishers,
  series,
  topics,
} from "../../database/schema";
import { QueueService } from "../../infrastructure/queue.service";
import { AuditService } from "../audit/audit.service";
import { MediaService } from "../media/media.service";
import type { TtsRequest } from "./admin-books.dto";
import type { UploadedPage } from "./admin-books.upload";

type Executor = Pick<DatabaseService["db"], "select" | "insert" | "update" | "delete" | "execute">;
type BookRecord = typeof books.$inferSelect;
type Actor = { actorId: string; ip?: string };

@Injectable()
export class AdminBooksService {
  constructor(
    private readonly database: DatabaseService,
    private readonly media: MediaService,
    private readonly audit: AuditService,
    private readonly queue: QueueService,
  ) {}

  async create(input: BookUpsertRequest, actor: Actor): Promise<number> {
    if (input.status === "published") {
      throw new BadRequestException("Create a draft and upload its pages before publishing");
    }
    if (input.coverAssetKey !== null) this.validateCoverKey(input.coverAssetKey);
    return this.database.db.transaction(async (tx) => {
      await this.assertReferences(tx, input);
      const publisherId = await this.publisherId(tx, input.publisher);
      const slug = input.title
        .normalize("NFKD")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 80);
      const [book] = await tx
        .insert(books)
        .values({
          ...this.bookValues(input, publisherId),
          slug: `${slug || "book"}-${randomUUID()}`,
          pageCount: 0,
        })
        .returning();
      await this.replaceLinks(tx, book.id, input);
      await this.revision(tx, book, "Book created");
      await this.audit.record(
        { ...actor, action: "book.created", entity: "books", entityId: String(book.id) },
        tx,
      );
      return book.id;
    });
  }

  async update(id: number, input: BookUpsertRequest, actor: Actor): Promise<number> {
    if (input.coverAssetKey !== null) this.validateCoverKey(input.coverAssetKey);
    return this.database.db.transaction(async (tx) => {
      const before = await this.lockBook(tx, id);
      await this.assertReferences(tx, input);
      const publisherId = await this.publisherId(tx, input.publisher);
      if (input.status === "published") {
        await this.assertPublishable(tx, { ...before, ...this.bookValues(input, publisherId) });
      }
      const [book] = await tx
        .update(books)
        .set({
          ...this.bookValues(input, publisherId),
          publishedAt:
            input.status === "published" ? (before.publishedAt ?? new Date()) : before.publishedAt,
          updatedAt: new Date(),
        })
        .where(eq(books.id, id))
        .returning();
      await this.replaceLinks(tx, id, input);
      await this.revision(tx, book, "Book updated");
      await this.audit.record(
        { ...actor, action: "book.updated", entity: "books", entityId: String(id) },
        tx,
      );
      return id;
    });
  }

  async uploadPage(id: number, upload: UploadedPage, actor: Actor): Promise<BookPage> {
    const keys: string[] = [];
    try {
      const imageKey = await this.media.put(
        upload.image.buffer,
        upload.image.contentType,
        "book-page",
      );
      keys.push(imageKey);
      const audioKey = upload.audio
        ? await this.media.put(upload.audio.buffer, upload.audio.contentType, "book-audio")
        : null;
      if (audioKey) keys.push(audioKey);
      return await this.database.db.transaction(async (tx) => {
        const book = await this.lockBook(tx, id);
        this.requireDraft(book);
        const predicate = and(
          eq(bookPages.bookId, id),
          eq(bookPages.position, upload.metadata.position),
        );
        const [existing] = await tx.select().from(bookPages).where(predicate).limit(1);
        const values = {
          imageKey,
          audioKey,
          text: upload.metadata.text ?? null,
          audioDurationMs: upload.metadata.audioDurationMs ?? null,
          highlightMarks: upload.metadata.highlightMarks ?? null,
          updatedAt: new Date(),
        };
        const [page] = existing
          ? await tx.update(bookPages).set(values).where(eq(bookPages.id, existing.id)).returning()
          : await tx
              .insert(bookPages)
              .values({ ...values, bookId: id, position: upload.metadata.position })
              .returning();
        const [total] = await tx
          .select({ value: count() })
          .from(bookPages)
          .where(eq(bookPages.bookId, id));
        const [updatedBook] = await tx
          .update(books)
          .set({
            coverKey: book.coverKey ?? imageKey,
            pageCount: total.value,
            updatedAt: new Date(),
          })
          .where(eq(books.id, id))
          .returning();
        await this.revision(tx, updatedBook, existing ? "Page replaced" : "Page uploaded");
        await this.audit.record(
          { ...actor, action: "book.page_uploaded", entity: "books", entityId: String(id) },
          tx,
        );
        return BookPage.parse({
          position: page.position,
          imageUrl: this.media.sign(page.imageKey),
          audioUrl: this.media.signNullable(page.audioKey),
          audioDurationMs: page.audioDurationMs,
          highlightMarks: page.highlightMarks,
          text: page.text,
        });
      });
    } catch (error) {
      await Promise.allSettled(keys.map((key) => this.media.delete(key)));
      throw error;
    }
  }

  async publish(id: number, status: BookRecord["status"], actor: Actor): Promise<number> {
    return this.database.db.transaction(async (tx) => {
      const before = await this.lockBook(tx, id);
      if (status === "published") await this.assertPublishable(tx, before);
      const [book] = await tx
        .update(books)
        .set({
          status,
          publishedAt:
            status === "published" ? (before.publishedAt ?? new Date()) : before.publishedAt,
          updatedAt: new Date(),
        })
        .where(eq(books.id, id))
        .returning();
      await this.revision(tx, book, `Status changed to ${status}`);
      await this.audit.record(
        { ...actor, action: "book.status_changed", entity: "books", entityId: String(id) },
        tx,
      );
      return id;
    });
  }

  async revisions(id: number, pagination: Pagination): Promise<ListResponse<BookRevision>> {
    const offset = (pagination.page - 1) * pagination.perPage;
    if (!Number.isSafeInteger(offset) || offset < 0 || offset > 2_147_483_647) {
      throw new BadRequestException("Revision page is outside the supported range");
    }
    return this.database.db.transaction(
      async (tx) => {
        const [book] = await tx
          .select({ id: books.id })
          .from(books)
          .where(eq(books.id, id))
          .limit(1);
        if (!book) throw new NotFoundException("Book not found");
        const [total] = await tx
          .select({ value: count() })
          .from(bookRevisions)
          .where(eq(bookRevisions.bookId, id));
        const rows = await tx
          .select({
            id: bookRevisions.id,
            bookId: bookRevisions.bookId,
            version: bookRevisions.version,
            note: bookRevisions.note,
            createdAt: bookRevisions.createdAt,
            updatedAt: bookRevisions.updatedAt,
          })
          .from(bookRevisions)
          .where(eq(bookRevisions.bookId, id))
          .orderBy(desc(bookRevisions.version))
          .limit(pagination.perPage)
          .offset(offset);
        return {
          data: rows.map((row) =>
            BookRevision.parse({
              ...row,
              createdAt: row.createdAt.toISOString(),
              updatedAt: row.updatedAt.toISOString(),
            }),
          ),
          meta: {
            ...pagination,
            total: total.value,
            totalPages: Math.ceil(total.value / pagination.perPage),
          },
        };
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    );
  }

  async enqueueTts(id: number, input: TtsRequest, actor: Actor): Promise<ExportJob> {
    let job: { id?: string; remove(): Promise<void> } | undefined;
    try {
      return await this.database.db.transaction(async (tx) => {
        const book = await this.lockBook(tx, id);
        this.requireDraft(book);
        const [language] = await tx
          .select()
          .from(languages)
          .where(eq(languages.id, book.languageId))
          .limit(1);
        if (language?.code !== input.language)
          throw new BadRequestException("TTS language must match the book");
        const pages = await tx
          .select({ text: bookPages.text })
          .from(bookPages)
          .where(eq(bookPages.bookId, id));
        if (pages.length === 0 || pages.some((page) => !page.text?.trim())) {
          throw new BadRequestException("TTS requires text on every book page");
        }
        try {
          job = await this.queue.queue.add(
            "book.tts",
            { bookId: id, language: input.language, actorId: actor.actorId },
            { jobId: `book-tts-${id}-${randomUUID()}`, removeOnComplete: 100, removeOnFail: 1_000 },
          );
        } catch {
          throw new ServiceUnavailableException("TTS queue is unavailable");
        }
        await this.audit.record(
          { ...actor, action: "book.tts_queued", entity: "books", entityId: String(id) },
          tx,
        );
        return ExportJob.parse({
          jobId: job.id,
          status: "queued",
          downloadUrl: null,
          createdAt: new Date().toISOString(),
        });
      });
    } catch (error) {
      if (job) await job.remove().catch(() => undefined);
      throw error;
    }
  }

  private bookValues(input: BookUpsertRequest, publisherId: number | null) {
    return {
      title: input.title,
      languageId: input.languageId,
      levelId: input.levelId,
      ageRating: input.ageRating,
      authorId: input.authorId,
      publisherId,
      year: input.year,
      description: input.description,
      coverKey: input.coverAssetKey,
      seriesId: input.seriesId,
      status: input.status,
    };
  }

  private async lockBook(tx: Executor, id: number): Promise<BookRecord> {
    const [book] = await tx.select().from(books).where(eq(books.id, id)).for("update");
    if (!book) throw new NotFoundException("Book not found");
    return book;
  }

  private requireDraft(book: BookRecord): void {
    if (book.status !== "draft")
      throw new ConflictException("Only draft books can change page media");
  }

  private async assertReferences(tx: Executor, input: BookUpsertRequest): Promise<void> {
    const [language] = await tx
      .select({ id: languages.id })
      .from(languages)
      .where(eq(languages.id, input.languageId))
      .limit(1);
    const [level] = await tx
      .select({ id: levels.id })
      .from(levels)
      .where(eq(levels.id, input.levelId))
      .limit(1);
    if (!language || !level) throw new BadRequestException("Unknown book language or level");
    if (input.authorId !== null) {
      const [author] = await tx
        .select({ id: authors.id })
        .from(authors)
        .where(eq(authors.id, input.authorId))
        .limit(1);
      if (!author) throw new BadRequestException("Unknown book author");
    }
    if (input.seriesId !== null) {
      const [collection] = await tx
        .select()
        .from(series)
        .where(eq(series.id, input.seriesId))
        .limit(1);
      if (!collection || collection.languageId !== input.languageId)
        throw new BadRequestException("Unknown or incompatible series");
    }
    const categoryIds = [...new Set(input.categoryIds)];
    const topicIds = [...new Set(input.topicIds)];
    if (categoryIds.length) {
      const found = await tx
        .select({ id: categories.id })
        .from(categories)
        .where(inArray(categories.id, categoryIds));
      if (found.length !== categoryIds.length)
        throw new BadRequestException("Unknown book category");
    }
    if (topicIds.length) {
      const found = await tx
        .select({ id: topics.id })
        .from(topics)
        .where(inArray(topics.id, topicIds));
      if (found.length !== topicIds.length) throw new BadRequestException("Unknown book topic");
    }
  }

  private async publisherId(tx: Executor, publisher: string | null): Promise<number | null> {
    const name = publisher?.trim();
    if (!name) return null;
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`publisher:${name}`}))`);
    const [existing] = await tx
      .select({ id: publishers.id })
      .from(publishers)
      .where(eq(publishers.name, name))
      .limit(1);
    if (existing) return existing.id;
    const [created] = await tx.insert(publishers).values({ name }).returning({ id: publishers.id });
    return created.id;
  }

  private async replaceLinks(tx: Executor, id: number, input: BookUpsertRequest): Promise<void> {
    await tx.delete(bookCategories).where(eq(bookCategories.bookId, id));
    await tx.delete(bookTopics).where(eq(bookTopics.bookId, id));
    const categoryIds = [...new Set(input.categoryIds)];
    const topicIds = [...new Set(input.topicIds)];
    if (categoryIds.length)
      await tx
        .insert(bookCategories)
        .values(categoryIds.map((categoryId) => ({ bookId: id, categoryId })));
    if (topicIds.length)
      await tx.insert(bookTopics).values(topicIds.map((topicId) => ({ bookId: id, topicId })));
  }

  private async assertPublishable(tx: Executor, book: BookRecord): Promise<void> {
    if (!book.coverKey) throw new BadRequestException("A cover is required before publishing");
    this.validateCoverKey(book.coverKey);
    if (!(await this.media.exists(book.coverKey))) {
      throw new BadRequestException("The private cover asset is not available");
    }
    const pages = await tx
      .select()
      .from(bookPages)
      .where(eq(bookPages.bookId, book.id))
      .orderBy(bookPages.position);
    if (pages.length === 0 || pages.some((page, index) => page.position !== index + 1)) {
      throw new BadRequestException("Published pages must be contiguous and start at one");
    }
    for (const page of pages) {
      this.media.validateKey(page.imageKey);
      if (page.audioKey) this.media.validateKey(page.audioKey);
    }
    if (book.pageCount !== pages.length)
      throw new ConflictException("Book page count is inconsistent");
    await this.assertReferences(tx, {
      title: book.title,
      languageId: book.languageId,
      levelId: book.levelId,
      ageRating: book.ageRating,
      authorId: book.authorId,
      seriesId: book.seriesId,
      categoryIds: [],
      topicIds: [],
      publisher: null,
      year: book.year,
      coverAssetKey: book.coverKey,
      description: book.description ?? {},
      status: book.status,
    });
  }

  private async revision(tx: Executor, book: BookRecord, note: string): Promise<void> {
    // Every caller holds this book row lock, so version allocation is serialized.
    const [last] = await tx
      .select({ value: sql<number>`coalesce(max(${bookRevisions.version}), 0)::int` })
      .from(bookRevisions)
      .where(eq(bookRevisions.bookId, book.id));
    const pages = await tx
      .select()
      .from(bookPages)
      .where(eq(bookPages.bookId, book.id))
      .orderBy(bookPages.position);
    const categoryLinks = await tx
      .select({ categoryId: bookCategories.categoryId })
      .from(bookCategories)
      .where(eq(bookCategories.bookId, book.id));
    const topicLinks = await tx
      .select({ topicId: bookTopics.topicId })
      .from(bookTopics)
      .where(eq(bookTopics.bookId, book.id));
    await tx.insert(bookRevisions).values({
      bookId: book.id,
      version: last.value + 1,
      note,
      snapshot: {
        book,
        pages,
        categoryIds: categoryLinks.map((link) => link.categoryId),
        topicIds: topicLinks.map((link) => link.topicId),
      },
    });
  }

  private validateCoverKey(key: string): void {
    this.media.validateKey(key);
    if (key.endsWith(".mp3") || key.endsWith(".mp4")) {
      throw new BadRequestException("Book covers must be image assets");
    }
  }
}
