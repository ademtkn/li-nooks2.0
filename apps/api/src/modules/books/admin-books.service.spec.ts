import {
  BookPage,
  BookRevision,
  BookUpsertRequest,
  ExportJob,
  listResponse,
} from "@linooks/contracts";
import { BadRequestException, ConflictException } from "@nestjs/common";
import type { DatabaseService } from "../../database/database.service";
import {
  authors,
  bookCategories,
  bookPages,
  bookRevisions,
  bookTopics,
  books,
  categories,
  jobOutbox,
  languages,
  levels,
  publishers,
  series,
  topics,
  ttsJobs,
} from "../../database/schema";
import type { AuditService } from "../audit/audit.service";
import { MediaService } from "../media/media.service";
import type { PollyStubProvider } from "../tts/polly-stub.provider";
import { AdminBooksService } from "./admin-books.service";
import type { UploadedPage } from "./admin-books.upload";

jest.mock(
  "@aws-sdk/client-s3",
  () => ({
    S3Client: jest.fn(),
    PutObjectCommand: jest.fn(),
    GetObjectCommand: jest.fn(),
    DeleteObjectCommand: jest.fn(),
  }),
  { virtual: true },
);

const actor = { actorId: "00000000-0000-4000-8000-000000000301", ip: "192.0.2.1" };
const stamp = new Date("2026-12-08T00:00:00Z");
const bookFixture = () => ({
  id: 1,
  title: "Synthetic book",
  slug: "synthetic-book",
  languageId: 1,
  levelId: 1,
  ageRating: "6-8",
  authorId: null,
  publisherId: null,
  year: null,
  description: {},
  coverKey: "cover.png",
  readMinutes: 1,
  pageCount: 1,
  rating: 0,
  status: "draft",
  seriesId: null,
  publishedAt: null,
  createdAt: stamp,
  updatedAt: stamp,
});
const pageFixture = (position = 1) => ({
  id: position,
  bookId: 1,
  position,
  imageKey: `page-${position}.png`,
  text: "Synthetic story",
  audioKey: null,
  audioDurationMs: null,
  highlightMarks: null,
  createdAt: stamp,
  updatedAt: stamp,
});
const input = () =>
  BookUpsertRequest.parse({
    title: "Synthetic book",
    languageId: 1,
    levelId: 1,
    ageRating: "6-8",
    categoryIds: [],
    topicIds: [],
    authorId: null,
    publisher: null,
    year: null,
    coverAssetKey: null,
    seriesId: null,
    status: "draft",
  });
const upload = (): UploadedPage => ({
  metadata: { position: 1, text: "Synthetic story" },
  image: { buffer: Buffer.from("synthetic"), contentType: "image/png" },
});

/** Small transaction fixture; actual SQL locking and constraints are exercised by integration tests. */
function repositoryFixture() {
  type Row = Record<string, unknown>;
  type Query = Promise<Row[]> & {
    from(source: object): Query;
    where(): Query;
    limit(): Query;
    offset(): Query;
    orderBy(): Query;
    for(mode: string): Query;
  };
  const tables = new Map<object, Row[]>([
    [books, [bookFixture()]],
    [bookPages, [pageFixture()]],
    [bookRevisions, []],
    [languages, [{ id: 1, code: "en" }]],
    [levels, [{ id: 1 }]],
    [authors, []],
    [categories, []],
    [topics, []],
    [publishers, []],
    [series, []],
    [bookCategories, []],
    [bookTopics, []],
    [jobOutbox, []],
    [ttsJobs, []],
  ]);
  const locks = jest.fn();
  const update = jest.fn((table: object) => ({
    set: (values: Row) => ({
      where: () => ({
        returning: async () => {
          const rows = (tables.get(table) ?? []).map((row) => ({ ...row, ...values }));
          tables.set(table, rows);
          return rows;
        },
      }),
    }),
  }));
  const executor = {
    select: (projection?: Row) => {
      let table: object;
      const promise = Promise.resolve().then(() => {
        const rows = tables.get(table) ?? [];
        return projection?.value
          ? [
              {
                value:
                  table === bookRevisions
                    ? Math.max(0, ...rows.map((row) => Number(row.version)))
                    : rows.length,
              },
            ]
          : rows;
      });
      const chain: Query = Object.assign(promise, {
        from: (source: object) => {
          table = source;
          return chain;
        },
        where: () => chain,
        limit: () => chain,
        offset: () => chain,
        orderBy: () => chain,
        for: (mode: string) => {
          locks(mode);
          return chain;
        },
      });
      return chain;
    },
    update,
    insert: (table: object) => ({
      values: (values: Row | Row[]) => {
        const rows = tables.get(table) ?? [];
        const inserted = (Array.isArray(values) ? values : [values]).map((value, index) => ({
          ...(table === books ? bookFixture() : {}),
          id: rows.length + index + 1,
          createdAt: stamp,
          updatedAt: stamp,
          ...value,
        }));
        tables.set(table, [...rows, ...inserted]);
        return Object.assign(Promise.resolve(inserted), { returning: async () => inserted });
      },
    }),
    delete: (table: object) => ({
      where: async () => {
        tables.set(table, []);
      },
    }),
    execute: jest.fn().mockResolvedValue([]),
  };
  const transaction = jest.fn(async (run: (tx: typeof executor) => Promise<unknown>) => {
    const before = new Map([...tables].map(([table, rows]) => [table, structuredClone(rows)]));
    try {
      return await run(executor);
    } catch (error) {
      for (const [table, rows] of before) tables.set(table, rows);
      throw error;
    }
  });
  return {
    tables,
    executor,
    locks,
    update,
    transaction,
    database: { db: { ...executor, transaction } } as unknown as DatabaseService,
  };
}

describe("AdminBooksService", () => {
  let repository: ReturnType<typeof repositoryFixture>;
  const record = jest.fn();
  const put = jest.fn();
  const removeMedia = jest.fn();
  const exists = jest.fn();
  const assertEnabled = jest.fn();
  let service: AdminBooksService;

  beforeEach(() => {
    jest.clearAllMocks();
    repository = repositoryFixture();
    record.mockResolvedValue(undefined);
    put.mockResolvedValue("fresh-page.png");
    removeMedia.mockResolvedValue(undefined);
    exists.mockResolvedValue(true);
    assertEnabled.mockReturnValue(undefined);
    service = new AdminBooksService(
      repository.database,
      {
        put,
        delete: removeMedia,
        exists,
        validateKey: MediaService.prototype.validateKey,
        sign: (key: string) =>
          `https://api.example.invalid/api/v1/media/${key}?expires=123&signature=synthetic`,
        signNullable: (key: string | null) =>
          key
            ? `https://api.example.invalid/api/v1/media/${key}?expires=123&signature=synthetic`
            : null,
      } as unknown as MediaService,
      { record } as unknown as AuditService,
      { assertEnabled } as unknown as PollyStubProvider,
    );
  });

  it("rejects direct published creation and remote cover URLs before any database writes", async () => {
    await expect(service.create({ ...input(), status: "published" }, actor)).rejects.toThrow(
      BadRequestException,
    );
    await expect(
      service.create({ ...input(), coverAssetKey: "https://example.invalid/cover.png" }, actor),
    ).rejects.toThrow(BadRequestException);
    expect(repository.transaction).not.toHaveBeenCalled();
  });

  it("creates an empty draft, maps publisher text to its FK, and audits in the same transaction", async () => {
    repository.tables.set(books, []);
    const id = await service.create({ ...input(), publisher: "Synthetic Press" }, actor);
    expect(id).toBe(1);
    expect(repository.tables.get(books)?.[0]).toMatchObject({
      status: "draft",
      pageCount: 0,
      coverKey: null,
      publisherId: 1,
    });
    expect(repository.tables.get(publishers)?.[0]).toMatchObject({ name: "Synthetic Press" });
    expect(repository.tables.get(bookRevisions)?.[0]).toMatchObject({ bookId: 1, version: 1 });
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({ ...actor, action: "book.created" }),
      repository.executor,
    );
  });

  it("updates metadata under a book row lock and records a revision", async () => {
    await expect(
      service.update(
        1,
        { ...input(), title: "Updated synthetic book", coverAssetKey: "cover.png" },
        actor,
      ),
    ).resolves.toBe(1);
    expect(repository.locks).toHaveBeenCalledWith("update");
    expect(repository.tables.get(books)?.[0].title).toBe("Updated synthetic book");
    expect(repository.tables.get(bookRevisions)?.[0].version).toBe(1);
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({ action: "book.updated", entityId: "1" }),
      repository.executor,
    );
  });

  it("uses the first page as a missing draft cover and returns a signed BookPage", async () => {
    repository.tables.set(books, [{ ...bookFixture(), coverKey: null, pageCount: 0 }]);
    repository.tables.set(bookPages, []);
    const page = await service.uploadPage(1, upload(), actor);
    BookPage.parse(page);
    expect(page.imageUrl).toContain("?expires=");
    expect(repository.tables.get(books)?.[0]).toMatchObject({
      coverKey: "fresh-page.png",
      pageCount: 1,
    });
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({ action: "book.page_uploaded" }),
      repository.executor,
    );
  });

  it("replaces an occupied page position without increasing the page count", async () => {
    await service.uploadPage(1, upload(), actor);
    expect(repository.tables.get(bookPages)).toHaveLength(1);
    expect(repository.tables.get(bookPages)?.[0].imageKey).toBe("fresh-page.png");
    expect(repository.tables.get(books)?.[0].pageCount).toBe(1);
    expect(removeMedia).not.toHaveBeenCalled();
  });

  it("removes newly uploaded objects if the book is not a draft", async () => {
    repository.tables.set(books, [{ ...bookFixture(), status: "published" }]);
    await expect(service.uploadPage(1, upload(), actor)).rejects.toThrow(ConflictException);
    expect(removeMedia).toHaveBeenCalledWith("fresh-page.png");
    expect(record).not.toHaveBeenCalled();
    expect(repository.update).not.toHaveBeenCalled();
  });

  it("rolls back page writes and removes new media if audit persistence fails", async () => {
    record.mockRejectedValue(new Error("Synthetic audit outage"));
    await expect(service.uploadPage(1, upload(), actor)).rejects.toThrow("Synthetic audit outage");
    expect(repository.tables.get(bookPages)?.[0].imageKey).toBe("page-1.png");
    expect(removeMedia).toHaveBeenCalledWith("fresh-page.png");
  });

  it("rejects a missing cover or a page gap before changing publication status", async () => {
    repository.tables.set(books, [{ ...bookFixture(), coverKey: null }]);
    await expect(service.publish(1, "published", actor)).rejects.toThrow(BadRequestException);
    repository.tables.set(books, [bookFixture()]);
    repository.tables.set(bookPages, [pageFixture(2)]);
    await expect(service.publish(1, "published", actor)).rejects.toThrow(BadRequestException);
    expect(repository.update).not.toHaveBeenCalled();
    expect(record).not.toHaveBeenCalled();
  });

  it("rejects a syntactically valid cover key that has no private object", async () => {
    exists.mockResolvedValue(false);
    await expect(service.publish(1, "published", actor)).rejects.toThrow(BadRequestException);
    expect(repository.update).not.toHaveBeenCalled();
  });

  it("publishes a contiguous book with a revision and audit trail", async () => {
    await expect(service.publish(1, "published", actor)).resolves.toBe(1);
    expect(repository.tables.get(books)?.[0]).toMatchObject({
      status: "published",
      publishedAt: expect.any(Date),
    });
    expect(repository.tables.get(bookRevisions)?.[0].version).toBe(1);
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({ action: "book.status_changed" }),
      repository.executor,
    );
  });

  it("returns contract revisions without internal snapshots or storage keys", async () => {
    repository.tables.set(bookRevisions, [
      {
        id: 1,
        bookId: 1,
        version: 1,
        note: "Synthetic revision",
        snapshot: { password: "not-public", key: "private.png" },
        createdAt: stamp,
        updatedAt: stamp,
      },
    ]);
    const result = await service.revisions(1, { page: 1, perPage: 20 });
    listResponse(BookRevision).parse(result);
    expect(result.data[0]).not.toHaveProperty("snapshot");
    expect(result.meta).toEqual({ page: 1, perPage: 20, total: 1, totalPages: 1 });
    expect(repository.transaction).toHaveBeenCalledWith(expect.any(Function), {
      isolationLevel: "repeatable read",
      accessMode: "read only",
    });
  });

  it.each([Number.MAX_SAFE_INTEGER, 1e100])(
    "rejects an oversized revision pagination offset before SQL",
    async (page) => {
      await expect(service.revisions(1, { page, perPage: 100 })).rejects.toThrow(
        BadRequestException,
      );
      expect(repository.transaction).not.toHaveBeenCalled();
    },
  );

  it("commits a durable TTS job and outbox intent atomically without fabricating audio", async () => {
    const result = await service.enqueueTts(1, { language: "en" }, actor);
    ExportJob.parse(result);
    expect(result).toMatchObject({ status: "queued", downloadUrl: null });
    expect(repository.tables.get(ttsJobs)?.[0]).toMatchObject({
      id: result.jobId,
      bookId: 1,
      actorId: actor.actorId,
      status: "queued",
      inputHash: expect.stringMatching(/^[a-f0-9]{64}$/),
    });
    expect(repository.tables.get(jobOutbox)?.[0]).toMatchObject({
      topic: "book.tts",
      payload: { jobId: result.jobId, bookId: 1 },
    });
    expect(repository.update).not.toHaveBeenCalled();
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({ action: "book.tts_queued" }),
      repository.executor,
    );
  });

  it("rejects a disabled stub before writing queue intent", async () => {
    assertEnabled.mockImplementation(() => {
      throw new ConflictException("Stub disabled");
    });
    await expect(service.enqueueTts(1, { language: "en" }, actor)).rejects.toThrow(
      ConflictException,
    );
    expect(repository.tables.get(ttsJobs)).toEqual([]);
    expect(repository.tables.get(jobOutbox)).toEqual([]);
  });

  it("rolls back the durable TTS job and outbox intent when audit persistence fails", async () => {
    record.mockRejectedValue(new Error("Synthetic audit outage"));
    await expect(service.enqueueTts(1, { language: "en" }, actor)).rejects.toThrow(
      "Synthetic audit outage",
    );
    expect(repository.tables.get(ttsJobs)).toEqual([]);
    expect(repository.tables.get(jobOutbox)).toEqual([]);
  });
});
