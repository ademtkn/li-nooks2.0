import { createHash, randomUUID } from "node:crypto";
import { rm } from "node:fs/promises";
import { resolve } from "node:path";
import {
  ApiError,
  BookDetail,
  BookPage,
  BookRevision,
  BookSummary,
  Category,
  ExportJob,
  HomePayload,
  Id,
  KidProfile,
  KidReadingStats,
  Level,
  LoginResponse,
  QuizAttemptResult,
  QuizQuestionsPayload,
  ReadingLog,
  SearchResult,
  VideoItem,
  WordEntry,
  listResponse,
} from "@linooks/contracts";
import { ConfigService } from "@nestjs/config";
import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { and, eq, sql } from "drizzle-orm";
import type { InjectOptions, LightMyRequestResponse } from "fastify";
import { DatabaseService } from "../src/database/database.service";
import {
  auditLogs,
  badgeAwards,
  bookPages,
  books,
  coinSettings,
  coinTransactions,
  homeSectionBooks,
  jobOutbox,
  kids,
  readingLogs,
} from "../src/database/schema";
import { JobsService } from "../src/infrastructure/jobs.service";
import { QueueService } from "../src/infrastructure/queue.service";
import { RedisService } from "../src/infrastructure/redis.service";
import { BooksRepo } from "../src/modules/books/books.repo";
import { MediaService } from "../src/modules/media/media.service";
import { CONTENT_TEST_IP, ContentFixture, PNG, pageMultipart } from "./content-fixture";

type Account = Parameters<ContentFixture["account"]>[0];
const environmentKeys = [
  "RATE_LIMIT_AUTH_MAX",
  "RATE_LIMIT_MAX",
  "MEDIA_STORAGE",
  "MEDIA_DIRECTORY",
] as const;

describe("Content HTTP integration (real PostgreSQL, Redis, BullMQ and private media)", () => {
  let app: NestFastifyApplication | undefined;
  let fixture: ContentFixture | undefined;
  let database: DatabaseService;
  let redis: RedisService;
  let queue: QueueService;
  let media: MediaService;
  let bookEn = 0;
  let bookRu = 0;
  let draftBook = 0;
  let kidA: KidProfile;
  let kidB: KidProfile;
  let pin = "1234";
  const tokens = new Map<Account, LoginResponse>();
  const sessions: LoginResponse[] = [];
  const previous = new Map(environmentKeys.map((key) => [key, process.env[key]]));
  const directory = resolve(__dirname, "../.runtime/test-media", randomUUID());
  const completionSchema = QuizAttemptResult.pick({
    pointsEarned: true,
    coinsEarned: true,
    newBadges: true,
  });

  function fixtures(): ContentFixture {
    if (!fixture) throw new Error("Content fixtures are not initialized");
    return fixture;
  }

  function request(options: InjectOptions): Promise<LightMyRequestResponse> {
    if (!app) throw new Error("Content application is not initialized");
    return app.inject({ remoteAddress: CONTENT_TEST_IP, ...options });
  }

  function auth(account: Account = "parentA", childId?: number): Record<string, string> {
    const session = tokens.get(account);
    if (!session) throw new Error(`Missing synthetic ${account} session`);
    return {
      authorization: `Bearer ${session.accessToken}`,
      ...(childId ? { "x-kid-id": String(childId) } : {}),
    };
  }

  function expectError(
    response: LightMyRequestResponse,
    status: number,
    code: ApiError["error"]["code"],
  ): void {
    expect(response.statusCode).toBe(status);
    const error = ApiError.parse(response.json());
    expect(error.error.code).toBe(code);
    expect(error.error.requestId).toBe(response.headers["x-request-id"]);
    expect(response.body).not.toContain(fixtures().password);
    expect(response.body).not.toContain("password_hash");
    expect(response.body).not.toContain("pinHash");
  }

  async function login(account: Account): Promise<LoginResponse> {
    const response = await request({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: {
        username: fixtures().account(account).username,
        password: fixtures().password,
      },
    });
    expect(response.statusCode).toBe(200);
    const session = LoginResponse.parse(response.json());
    sessions.push(session);
    return session;
  }

  async function unlock(
    account: Account = "parentA",
    child = kidA,
    currentPin = pin,
  ): Promise<void> {
    const response = await request({
      method: "POST",
      url: "/api/v1/auth/kid",
      headers: auth(account),
      payload: { kidId: child.id, pin: currentPin },
    });
    expect(response.statusCode).toBe(204);
    expect(response.body).toBe("");
  }

  async function createBook(
    languageId: number,
    suffix: string,
    publish = true,
    audio = false,
  ): Promise<number> {
    const response = await request({
      method: "POST",
      url: "/api/v1/admin/books",
      headers: auth("admin"),
      payload: fixtures().metadata(languageId, suffix),
    });
    expect(response.statusCode).toBe(201);
    const id = Id.parse(response.json().id);
    fixtures().bookIds.push(id);
    for (const position of [1, 2]) {
      const multipart = pageMultipart(position, audio);
      const upload = await request({
        method: "POST",
        url: `/api/v1/admin/books/${id}/pages`,
        headers: { ...auth("admin"), ...multipart.headers },
        payload: multipart.payload,
      });
      expect(upload.statusCode).toBe(201);
      const page = BookPage.parse(upload.json());
      fixtures().rememberUrl(page.imageUrl);
      fixtures().rememberUrl(page.audioUrl);
    }
    if (publish) {
      const result = await request({
        method: "POST",
        url: `/api/v1/admin/books/${id}/publish`,
        headers: auth("admin"),
        payload: { status: "published" },
      });
      expect(result.statusCode).toBe(200);
      expect(result.json()).toEqual({ id });
    }
    return id;
  }

  async function openLog(bookId: number, mode: "read" | "listen" = "read"): Promise<number> {
    const response = await request({
      method: "POST",
      url: "/api/v1/logs/open",
      headers: auth("parentA", kidA.id),
      payload: { kidId: kidA.id, bookId, mode, source: "web" },
    });
    expect(response.statusCode).toBe(201);
    return Id.parse(response.json().logId);
  }

  const mediaPath = (url: string) => {
    const parsed = new URL(url);
    return `${parsed.pathname}${parsed.search}`;
  };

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
    for (const account of ["parentA", "parentB", "admin", "teacher"] as const)
      tokens.set(account, await login(account));
    bookEn = await createBook(fixture.languageEn, "English");
    bookRu = await createBook(fixture.languageRu, "Russian", true, true);
    draftBook = await createBook(fixture.languageEn, "Draft", false);
    await database.db.insert(homeSectionBooks).values([
      { sectionId: fixture.sectionIds[0], bookId: bookEn },
      { sectionId: fixture.sectionIds[0], bookId: bookRu },
    ]);
    for (const account of ["parentA", "parentB"] as const) {
      const response = await request({
        method: "POST",
        url: "/api/v1/kids",
        headers: auth(account),
        payload: {
          name: `Synthetic ${account} ${fixture.runId.slice(0, 8)}`,
          birthYear: 2020,
          pin,
          avatarId: fixture.itemIds[0],
        },
      });
      expect(response.statusCode).toBe(201);
      const child = KidProfile.parse(response.json());
      fixture.kidIds.push(child.id);
      if (account === "parentA") kidA = child;
      else kidB = child;
    }
    await fixture.seedQuiz(bookEn, kidA.id);
  });

  afterAll(async () => {
    try {
      if (fixture && queue) await fixture.cleanup(queue);
    } finally {
      try {
        if (redis?.client.status === "ready") {
          const ipHash = createHash("sha256").update(CONTENT_TEST_IP).digest("hex");
          const keys = [`linooks:rate:auth:${ipHash}`, `linooks:rate:general:${ipHash}`];
          for (const session of sessions) {
            const payload = JSON.parse(
              Buffer.from(session.accessToken.split(".")[1], "base64url").toString("utf8"),
            ) as { sid: string };
            for (const kidId of fixture?.kidIds ?? [])
              keys.push(`linooks:kid-pin:${session.user.id}:${payload.sid}:${kidId}`);
          }
          await redis.client.del(...keys);
        }
      } finally {
        try {
          await app?.close();
        } finally {
          await rm(directory, { recursive: true, force: true });
          for (const key of environmentKeys) {
            const value = previous.get(key);
            if (value === undefined) Reflect.deleteProperty(process.env, key);
            else process.env[key] = value;
          }
        }
      }
    }
  });

  it("creates and edits an admin draft, validates multipart bytes, publishes it and lists revisions", async () => {
    const input = fixtures().metadata(fixtures().languageEn, "Admin workflow");
    const created = await request({
      method: "POST",
      url: "/api/v1/admin/books",
      headers: auth("admin"),
      payload: input,
    });
    expect(created.statusCode).toBe(201);
    const id = Id.parse(created.json().id);
    fixtures().bookIds.push(id);
    expectError(
      await request({ method: "GET", url: `/api/v1/books/${id}`, headers: auth() }),
      404,
      "NOT_FOUND",
    );
    expectError(
      await request({
        method: "POST",
        url: `/api/v1/admin/books/${id}/publish`,
        headers: auth("admin"),
        payload: { status: "published" },
      }),
      400,
      "VALIDATION_ERROR",
    );
    const revised = { ...input, title: `${input.title} revised` };
    const updated = await request({
      method: "PATCH",
      url: `/api/v1/admin/books/${id}`,
      headers: auth("admin"),
      payload: revised,
    });
    expect(updated.statusCode).toBe(200);
    expect(updated.json()).toEqual({ id });
    const invalid = pageMultipart(1, false, true);
    expectError(
      await request({
        method: "POST",
        url: `/api/v1/admin/books/${id}/pages`,
        headers: { ...auth("admin"), ...invalid.headers },
        payload: invalid.payload,
      }),
      400,
      "VALIDATION_ERROR",
    );
    const multipart = pageMultipart(1);
    const upload = await request({
      method: "POST",
      url: `/api/v1/admin/books/${id}/pages`,
      headers: { ...auth("admin"), ...multipart.headers },
      payload: multipart.payload,
    });
    expect(upload.statusCode).toBe(201);
    fixtures().rememberUrl(BookPage.parse(upload.json()).imageUrl);
    const published = await request({
      method: "POST",
      url: `/api/v1/admin/books/${id}/publish`,
      headers: auth("admin"),
      payload: { status: "published" },
    });
    expect(published.statusCode).toBe(200);
    const detail = await request({ method: "GET", url: `/api/v1/books/${id}`, headers: auth() });
    expect(detail.statusCode).toBe(200);
    expect(BookDetail.parse(detail.json())).toMatchObject({
      id,
      title: revised.title,
      pageCount: 1,
      status: "published",
    });
    const revisions = await request({
      method: "GET",
      url: `/api/v1/admin/books/${id}/revisions?page=1&perPage=2`,
      headers: auth("admin"),
    });
    expect(revisions.statusCode).toBe(200);
    const history = listResponse(BookRevision).parse(revisions.json());
    expect(history.meta.total).toBe(4);
    expect(history.data.map((revision) => revision.version)).toEqual([4, 3]);
    expect(revisions.body).not.toContain("snapshot");
  });

  it("denies non-admin writes while allowing a teacher to read the published catalog", async () => {
    const denied: InjectOptions[] = [
      { method: "POST", url: "/api/v1/admin/books", payload: fixtures().metadata() },
      { method: "PATCH", url: `/api/v1/admin/books/${bookEn}`, payload: fixtures().metadata() },
      { method: "POST", url: `/api/v1/admin/books/${bookEn}/pages`, payload: {} },
      {
        method: "POST",
        url: `/api/v1/admin/books/${bookEn}/pages/tts`,
        payload: { language: "en" },
      },
      {
        method: "POST",
        url: `/api/v1/admin/books/${bookEn}/publish`,
        payload: { status: "archived" },
      },
      { method: "GET", url: `/api/v1/admin/books/${bookEn}/revisions` },
    ];
    for (const options of denied)
      expectError(await request({ ...options, headers: auth("teacher") }), 403, "FORBIDDEN");
    expectError(await request({ method: "GET", url: "/api/v1/books" }), 401, "UNAUTHENTICATED");
    const teacher = await request({
      method: "GET",
      url: `/api/v1/books/${bookEn}`,
      headers: auth("teacher"),
    });
    expect(teacher.statusCode).toBe(200);
    BookDetail.parse(teacher.json());
  });

  it("filters published books by language, level, category, text and section with precise pagination", async () => {
    const base = `/api/v1/books?q=${fixtures().prefix}`;
    for (const section of ["new", "popular", "by_level"]) {
      const response = await request({
        method: "GET",
        url: `${base}&section=${section}&page=1&perPage=1`,
        headers: auth(),
      });
      expect(response.statusCode).toBe(200);
      const result = listResponse(BookSummary).parse(response.json());
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBeGreaterThanOrEqual(2);
      expect(result.meta.totalPages).toBe(result.meta.total);
      expect(result.data[0].status).toBe("published");
    }
    const language = await request({
      method: "GET",
      url: `${base}&language=ru&level=L1&categoryId=${fixtures().categoryIds[0]}`,
      headers: auth(),
    });
    expect(language.statusCode).toBe(200);
    const ru = listResponse(BookSummary).parse(language.json());
    expect(ru.data.map((book) => book.id)).toEqual([bookRu]);
    expect(ru.data[0].languageCode).toBe("ru");
    const none = await request({ method: "GET", url: `${base}&level=L2`, headers: auth() });
    expect(listResponse(BookSummary).parse(none.json()).data).toEqual([]);
    const literal = await request({ method: "GET", url: `${base}%25`, headers: auth() });
    expect(listResponse(BookSummary).parse(literal.json()).data).toEqual([]);
  });

  it("serves public categories, levels and search with shared schemas and signed icons", async () => {
    const categoryResponse = await request({
      method: "GET",
      url: "/api/v1/categories?perPage=100",
    });
    expect(categoryResponse.statusCode).toBe(200);
    const category = listResponse(Category)
      .parse(categoryResponse.json())
      .data.find((row) => row.id === fixtures().categoryIds[0]);
    expect(category?.iconUrl).toContain("signature=");
    const levelResponse = await request({ method: "GET", url: "/api/v1/levels" });
    expect(levelResponse.statusCode).toBe(200);
    expect(
      listResponse(Level)
        .parse(levelResponse.json())
        .data.some((level) => level.code === "L1"),
    ).toBe(true);
    const search = await request({
      method: "GET",
      url: `/api/v1/search?q=${fixtures().prefix}`,
      headers: { "accept-language": "en" },
    });
    expect(search.statusCode).toBe(200);
    const result = SearchResult.parse(search.json());
    expect(result.books.some((book) => book.id === bookEn)).toBe(true);
    expect(result.categories.some((row) => row.id === fixtures().categoryIds[0])).toBe(true);
    expect(result.books.some((book) => book.id === draftBook)).toBe(false);
    expectError(
      await request({ method: "GET", url: "/api/v1/search?q=" }),
      400,
      "VALIDATION_ERROR",
    );
  });

  it("requires a PIN-bound child for pages and rejects unsigned, tampered and expired media URLs", async () => {
    expectError(
      await request({
        method: "GET",
        url: `/api/v1/books/${bookEn}/pages`,
        headers: auth("parentA", kidA.id),
      }),
      403,
      "FORBIDDEN",
    );
    await unlock();
    const response = await request({
      method: "GET",
      url: `/api/v1/books/${bookEn}/pages`,
      headers: auth("parentA", kidA.id),
    });
    expect(response.statusCode).toBe(200);
    const pages = BookPage.array().parse(response.json().pages);
    expect(pages.map((page) => page.position)).toEqual([1, 2]);
    const image = await request({ method: "GET", url: mediaPath(pages[0].imageUrl) });
    expect(image.statusCode).toBe(200);
    expect(image.headers["content-type"]).toContain("image/png");
    expect(image.rawPayload).toEqual(PNG);
    const url = new URL(pages[0].imageUrl);
    expectError(await request({ method: "GET", url: url.pathname }), 403, "FORBIDDEN");
    const signature = url.searchParams.get("signature") ?? "";
    url.searchParams.set("signature", `${signature[0] === "a" ? "b" : "a"}${signature.slice(1)}`);
    expectError(await request({ method: "GET", url: mediaPath(url.href) }), 403, "FORBIDDEN");
    url.searchParams.set("expires", String(Math.floor(Date.now() / 1000) - 1));
    expectError(await request({ method: "GET", url: mediaPath(url.href) }), 403, "FORBIDDEN");
    expectError(
      await request({
        method: "GET",
        url: `/api/v1/books/${draftBook}/pages`,
        headers: auth("parentA", kidA.id),
      }),
      404,
      "NOT_FOUND",
    );
  });

  it("never signs draft page replacements when a book is unpublished between lookup and page selection", async () => {
    await unlock();
    if (!app) throw new Error("Content application is not initialized");
    const repo = app.get(BooksRepo);
    const originalFind = repo.find.bind(repo);
    const [page] = await database.db
      .select()
      .from(bookPages)
      .where(and(eq(bookPages.bookId, bookEn), eq(bookPages.position, 1)));
    const draftKey = await fixtures().put(PNG, "image/png");
    const signing = jest.spyOn(media, "sign");
    const lookup = jest.spyOn(repo, "find").mockImplementationOnce(async (id) => {
      const publishedSnapshot = await originalFind(id);
      await database.db.update(books).set({ status: "draft" }).where(eq(books.id, bookEn));
      await database.db
        .update(bookPages)
        .set({ imageKey: draftKey })
        .where(eq(bookPages.id, page.id));
      return publishedSnapshot;
    });
    try {
      const response = await request({
        method: "GET",
        url: `/api/v1/books/${bookEn}/pages`,
        headers: auth("parentA", kidA.id),
      });
      expectError(response, 404, "NOT_FOUND");
      expect(signing).not.toHaveBeenCalledWith(draftKey);
    } finally {
      lookup.mockRestore();
      signing.mockRestore();
      await database.db.transaction(async (tx) => {
        await tx
          .update(bookPages)
          .set({ imageKey: page.imageKey })
          .where(eq(bookPages.id, page.id));
        await tx.update(books).set({ status: "published" }).where(eq(books.id, bookEn));
      });
    }
  });

  it("returns a child home, private video and dictionary media and never reveals quiz correctness", async () => {
    await unlock();
    const headers = { ...auth("parentA", kidA.id), "accept-language": "en" };
    const homeResponse = await request({ method: "GET", url: "/api/v1/home", headers });
    expect(homeResponse.statusCode).toBe(200);
    const home = HomePayload.parse(homeResponse.json());
    expect(home.greetingName).toBe(kidA.name);
    expect(
      home.sections
        .find((section) => section.id === fixtures().sectionIds[0])
        ?.books.map((book) => book.id),
    ).toContain(bookEn);
    const videoResponse = await request({
      method: "GET",
      url: "/api/v1/videos?perPage=100",
      headers,
    });
    expect(videoResponse.statusCode).toBe(200);
    const video = listResponse(VideoItem)
      .parse(videoResponse.json())
      .data.find((row) => row.id === fixtures().videoIds[0]);
    expect(video?.streamUrl).toContain("signature=");
    const stream = await request({ method: "GET", url: mediaPath(video?.streamUrl ?? "") });
    expect(stream.statusCode).toBe(200);
    expect(stream.headers["content-type"]).toContain("video/mp4");
    const wordResponse = await request({
      method: "GET",
      url: `/api/v1/words/${fixtures().word.toUpperCase()}`,
      headers,
    });
    expect(wordResponse.statusCode).toBe(200);
    const word = WordEntry.parse(wordResponse.json());
    expect(word.level).toBe("L1");
    expect(word.pronunciationUrl).toContain("signature=");
    const quiz = await request({ method: "GET", url: `/api/v1/books/${bookEn}/quiz`, headers });
    expect(quiz.statusCode).toBe(200);
    expect(QuizQuestionsPayload.parse(quiz.json()).questions[0].choices).toHaveLength(2);
    expect(quiz.body).not.toMatch(/is_correct|isCorrect/);
    expectError(
      await request({ method: "GET", url: `/api/v1/words/missing-${fixtures().runId}`, headers }),
      404,
      "NOT_FOUND",
    );
  });

  it("lists and updates only the authenticated parent's child and hashes PIN changes", async () => {
    const list = await request({
      method: "GET",
      url: "/api/v1/kids?page=1&perPage=10",
      headers: auth(),
    });
    expect(list.statusCode).toBe(200);
    const result = listResponse(KidProfile).parse(list.json());
    expect(result.data.map((kid) => kid.id)).toEqual([kidA.id]);
    expect(result.data[0].avatarUrl).toContain("signature=");
    expect(list.body).not.toContain("pin_hash");
    expectError(
      await request({
        method: "PATCH",
        url: `/api/v1/kids/${kidA.id}`,
        headers: auth("parentB"),
        payload: { name: "Synthetic intruder" },
      }),
      404,
      "NOT_FOUND",
    );
    expectError(
      await request({
        method: "PATCH",
        url: `/api/v1/kids/${kidA.id}`,
        headers: auth(),
        payload: { avatarId: fixtures().itemIds[1] },
      }),
      403,
      "FORBIDDEN",
    );
    const update = await request({
      method: "PATCH",
      url: `/api/v1/kids/${kidA.id}`,
      headers: auth(),
      payload: {
        name: `Synthetic updated ${fixtures().runId.slice(0, 8)}`,
        pin: "4321",
        parentId: fixtures().account("parentB").id,
      },
    });
    expect(update.statusCode).toBe(204);
    pin = "4321";
    const [stored] = await database.db.select().from(kids).where(eq(kids.id, kidA.id));
    expect(stored.pinHash).toMatch(/^\$argon2id\$/);
    expect(stored.pinHash).not.toBe(pin);
    expect(stored.parentId).toBe(fixtures().account("parentA").id);
    expectError(
      await request({ method: "GET", url: "/api/v1/home", headers: auth("parentA", kidA.id) }),
      403,
      "FORBIDDEN",
    );
    const refreshed = await request({ method: "GET", url: "/api/v1/kids", headers: auth() });
    kidA = listResponse(KidProfile).parse(refreshed.json()).data[0];
    await unlock();
  });

  it("isolates PIN proofs by parent, session and child and rejects wrong PINs", async () => {
    expectError(
      await request({
        method: "POST",
        url: "/api/v1/auth/kid",
        headers: auth("parentB"),
        payload: { kidId: kidA.id, pin },
      }),
      404,
      "NOT_FOUND",
    );
    expectError(
      await request({
        method: "POST",
        url: "/api/v1/auth/kid",
        headers: auth(),
        payload: { kidId: kidA.id, pin: "0000" },
      }),
      403,
      "FORBIDDEN",
    );
    const another = await login("parentA");
    expectError(
      await request({
        method: "GET",
        url: "/api/v1/home",
        headers: { authorization: `Bearer ${another.accessToken}`, "x-kid-id": String(kidA.id) },
      }),
      403,
      "FORBIDDEN",
    );
    expectError(
      await request({ method: "GET", url: "/api/v1/home", headers: auth("parentA", kidB.id) }),
      404,
      "NOT_FOUND",
    );
    expectError(
      await request({ method: "GET", url: "/api/v1/home", headers: auth("teacher", kidA.id) }),
      403,
      "FORBIDDEN",
    );
    expectError(
      await request({
        method: "POST",
        url: "/api/v1/kids",
        headers: auth("teacher"),
        payload: { name: "Synthetic Reader", birthYear: 2020, pin },
      }),
      403,
      "FORBIDDEN",
    );
  });

  it("rejects mismatched children, unpublished books and unavailable audio at reading-open", async () => {
    await unlock();
    const headers = auth("parentA", kidA.id);
    expectError(
      await request({
        method: "POST",
        url: "/api/v1/logs/open",
        headers,
        payload: { kidId: kidB.id, bookId: bookEn, mode: "read", source: "web" },
      }),
      403,
      "FORBIDDEN",
    );
    expectError(
      await request({
        method: "POST",
        url: "/api/v1/logs/open",
        headers,
        payload: { kidId: kidA.id, bookId: draftBook, mode: "read", source: "web" },
      }),
      404,
      "NOT_FOUND",
    );
    expectError(
      await request({
        method: "POST",
        url: "/api/v1/logs/open",
        headers,
        payload: { kidId: kidA.id, bookId: bookEn, mode: "listen", source: "web" },
      }),
      409,
      "CONFLICT",
    );
  });

  it("serializes progress and completion, credits one reward and emits one notification", async () => {
    await unlock();
    const headers = auth("parentA", kidA.id);
    const logId = await openLog(bookEn);
    expectError(
      await request({
        method: "POST",
        url: `/api/v1/logs/${logId}/complete`,
        headers,
        payload: { pagesRead: 2, secondsSpent: 60 },
      }),
      409,
      "CONFLICT",
    );
    expectError(
      await request({
        method: "PATCH",
        url: `/api/v1/logs/${logId}/progress`,
        headers,
        payload: { lastPage: 3 },
      }),
      400,
      "VALIDATION_ERROR",
    );
    const progress = await Promise.all(
      [
        { lastPage: 1, secondsSpent: 90 },
        { lastPage: 2, secondsSpent: 40 },
      ].map((payload) =>
        request({ method: "PATCH", url: `/api/v1/logs/${logId}/progress`, headers, payload }),
      ),
    );
    expect(progress.map((response) => response.statusCode)).toEqual([204, 204]);
    const completions = await Promise.all(
      [1, 2].map(() =>
        request({
          method: "POST",
          url: `/api/v1/logs/${logId}/complete`,
          headers,
          payload: { pagesRead: 2, secondsSpent: 60 },
        }),
      ),
    );
    const [setting] = await database.db
      .select()
      .from(coinSettings)
      .where(eq(coinSettings.action, "reading_complete"));
    const earned = setting?.amount ?? 0;
    const stableReward = (response: LightMyRequestResponse) => {
      const reward = completionSchema.parse(response.json());
      return { ...reward, newBadges: reward.newBadges.map((badge) => badge.id) };
    };
    expect(stableReward(completions[0])).toEqual(stableReward(completions[1]));
    for (const response of completions) {
      expect(response.statusCode).toBe(200);
      expect(completionSchema.parse(response.json())).toMatchObject({
        pointsEarned: 0,
        coinsEarned: earned,
      });
    }
    const [log] = await database.db.select().from(readingLogs).where(eq(readingLogs.id, logId));
    expect(log).toMatchObject({ completed: true, pagesRead: 2, secondsSpent: 90 });
    expect(log.finishedAt).toBeInstanceOf(Date);
    const outbox = await database.db
      .select()
      .from(jobOutbox)
      .where(
        and(
          eq(jobOutbox.topic, "reading.reward"),
          eq(sql<string>`${jobOutbox.payload}->>'logId'`, String(logId)),
        ),
      );
    expect(outbox).toHaveLength(1);
    const audit = await database.db
      .select()
      .from(auditLogs)
      .where(and(eq(auditLogs.action, "reading.complete"), eq(auditLogs.entityId, String(logId))));
    expect(audit).toHaveLength(1);
    const [child] = await database.db.select().from(kids).where(eq(kids.id, kidA.id));
    expect(child.coinsBalance).toBe(earned);
    const ledger = await database.db
      .select()
      .from(coinTransactions)
      .where(
        and(
          eq(coinTransactions.kidId, kidA.id),
          eq(coinTransactions.refType, "reading_log"),
          eq(coinTransactions.refId, logId),
        ),
      );
    expect(ledger).toHaveLength(earned > 0 ? 1 : 0);
    expectError(
      await request({
        method: "PATCH",
        url: `/api/v1/logs/${logId}/progress`,
        headers,
        payload: { lastPage: 2, secondsSpent: 100 },
      }),
      409,
      "CONFLICT",
    );
    await unlock("parentB", kidB, "1234");
    expectError(
      await request({
        method: "PATCH",
        url: `/api/v1/logs/${logId}/progress`,
        headers: auth("parentB", kidB.id),
        payload: { lastPage: 2 },
      }),
      404,
      "NOT_FOUND",
    );
  });

  it("reports owned reading history, completed listening, real quiz attempts and badge totals", async () => {
    await unlock();
    const logId = await openLog(bookRu, "listen");
    const headers = auth("parentA", kidA.id);
    expect(
      (
        await request({
          method: "PATCH",
          url: `/api/v1/logs/${logId}/progress`,
          headers,
          payload: { lastPage: 2, secondsSpent: 120 },
        })
      ).statusCode,
    ).toBe(204);
    expect(
      (
        await request({
          method: "POST",
          url: `/api/v1/logs/${logId}/complete`,
          headers,
          payload: { pagesRead: 2, secondsSpent: 120 },
        })
      ).statusCode,
    ).toBe(200);
    const history = await request({
      method: "GET",
      url: `/api/v1/kids/${kidA.id}/logs?page=1&perPage=1`,
      headers: auth(),
    });
    expect(history.statusCode).toBe(200);
    const logs = listResponse(ReadingLog).parse(history.json());
    expect(logs.meta.total).toBe(2);
    expect(logs.data[0].coverUrl).toContain("signature=");
    const statsResponse = await request({
      method: "GET",
      url: `/api/v1/kids/${kidA.id}/stats`,
      headers: auth(),
    });
    expect(statsResponse.statusCode).toBe(200);
    const stats = KidReadingStats.parse(statsResponse.json());
    expect(stats).toMatchObject({
      booksRead: 1,
      booksListened: 1,
      pagesRead: 4,
      listenMinutes: 2,
      quizzesTaken: 1,
      badgesEarned: (
        await database.db.select().from(badgeAwards).where(eq(badgeAwards.kidId, kidA.id))
      ).length,
    });
    expect(stats.daily.reduce((sum, day) => sum + day.booksFinished, 0)).toBe(2);
    expect(stats.daily.every((day) => /^\d{4}-\d{2}-\d{2}$/.test(day.date))).toBe(true);
    expectError(
      await request({
        method: "GET",
        url: `/api/v1/kids/${kidA.id}/logs`,
        headers: auth("parentB"),
      }),
      404,
      "NOT_FOUND",
    );
    expectError(
      await request({
        method: "GET",
        url: `/api/v1/kids/${kidA.id}/stats`,
        headers: auth("parentB"),
      }),
      404,
      "NOT_FOUND",
    );
  });

  it("keeps the published history title and cover without signing replacement draft media", async () => {
    const [original] = await database.db.select().from(books).where(eq(books.id, bookEn));
    const [page] = await database.db
      .select()
      .from(bookPages)
      .where(and(eq(bookPages.bookId, bookEn), eq(bookPages.position, 1)));
    const draftKey = await fixtures().put(PNG, "image/png");
    const draftTitle = `${fixtures().prefix} confidential draft`;
    await database.db.transaction(async (tx) => {
      await tx
        .update(books)
        .set({ status: "draft", coverKey: null, title: draftTitle })
        .where(eq(books.id, bookEn));
      await tx.update(bookPages).set({ imageKey: draftKey }).where(eq(bookPages.id, page.id));
    });
    const signing = jest.spyOn(media, "sign");
    try {
      const response = await request({
        method: "GET",
        url: `/api/v1/kids/${kidA.id}/logs`,
        headers: auth(),
      });
      expect(response.statusCode).toBe(200);
      const history = listResponse(ReadingLog).parse(response.json());
      const entry = history.data.find((row) => row.bookId === bookEn);
      expect(entry?.title).toBe(original.title);
      expect(entry?.coverUrl).toContain("signature=");
      expect(new URL(entry?.coverUrl ?? "").pathname.split("/").at(-1)).toBe(original.coverKey);
      expect(response.body).not.toContain(draftTitle);
      expect(response.body).not.toContain(draftKey);
      expect(signing).not.toHaveBeenCalledWith(draftKey);
      const image = await request({ method: "GET", url: mediaPath(entry?.coverUrl ?? "") });
      expect(image.statusCode).toBe(200);
      expect(image.rawPayload).toEqual(PNG);
    } finally {
      signing.mockRestore();
      await database.db.transaction(async (tx) => {
        await tx
          .update(bookPages)
          .set({ imageKey: page.imageKey })
          .where(eq(bookPages.id, page.id));
        await tx
          .update(books)
          .set({ status: original.status, coverKey: original.coverKey, title: original.title })
          .where(eq(books.id, bookEn));
      });
    }
  });

  it("lets an existing session finish an archived book while rejecting a new open", async () => {
    await unlock();
    const logId = await openLog(bookEn);
    expect(
      (
        await request({
          method: "POST",
          url: `/api/v1/admin/books/${bookEn}/publish`,
          headers: auth("admin"),
          payload: { status: "archived" },
        })
      ).statusCode,
    ).toBe(200);
    expectError(
      await request({
        method: "POST",
        url: "/api/v1/logs/open",
        headers: auth("parentA", kidA.id),
        payload: { kidId: kidA.id, bookId: bookEn, mode: "read", source: "web" },
      }),
      404,
      "NOT_FOUND",
    );
    expect(
      (
        await request({
          method: "PATCH",
          url: `/api/v1/logs/${logId}/progress`,
          headers: auth("parentA", kidA.id),
          payload: { lastPage: 2, secondsSpent: 10 },
        })
      ).statusCode,
    ).toBe(204);
    expect(
      (
        await request({
          method: "POST",
          url: `/api/v1/logs/${logId}/complete`,
          headers: auth("parentA", kidA.id),
          payload: { pagesRead: 2, secondsSpent: 10 },
        })
      ).statusCode,
    ).toBe(200);
    expect(
      (
        await request({
          method: "POST",
          url: `/api/v1/admin/books/${bookEn}/publish`,
          headers: auth("admin"),
          payload: { status: "published" },
        })
      ).statusCode,
    ).toBe(200);
  });

  it("queues a real dedicated TTS stub job without claiming narration was generated", async () => {
    app?.get(ConfigService).set("TTS_STUB_ENABLED", true);
    expectError(
      await request({
        method: "POST",
        url: `/api/v1/admin/books/${draftBook}/pages/tts`,
        headers: auth("admin"),
        payload: { language: "ru" },
      }),
      400,
      "VALIDATION_ERROR",
    );
    const response = await request({
      method: "POST",
      url: `/api/v1/admin/books/${draftBook}/pages/tts`,
      headers: auth("admin"),
      payload: { language: "en" },
    });
    expect(response.statusCode).toBe(202);
    await app?.get(JobsService).dispatchOnce();
    const result = ExportJob.parse(response.json());
    expect(result.status).toBe("queued");
    expect(result.downloadUrl).toBeNull();
    let queued = false;
    for (let attempt = 0; attempt < 50 && !queued; attempt += 1) {
      const jobs = await queue.ttsQueue.getJobs(
        ["wait", "delayed", "active", "completed", "failed"],
        0,
        -1,
      );
      queued = jobs.some((job) => job.name === "book.tts" && job.data.bookId === draftBook);
      if (!queued) await new Promise((done) => setTimeout(done, 100));
    }
    expect(queued).toBe(true);
    for (let attempt = 0; attempt < 100; attempt += 1) {
      const statusResponse = await request({
        method: "GET",
        url: `/api/v1/admin/books/${draftBook}/pages/tts/${result.jobId}`,
        headers: auth("admin"),
      });
      const state = ExportJob.parse(statusResponse.json());
      if (state.status === "ready") break;
      expect(state.status).not.toBe("failed");
      await new Promise((done) => setTimeout(done, 50));
      if (attempt === 99) throw new Error("Synthetic TTS stub timed out");
    }
  });

  it("normalizes invalid ID, header and body inputs to ApiError without database detail leaks", async () => {
    expectError(
      await request({ method: "GET", url: "/api/v1/books/1.5", headers: auth() }),
      400,
      "VALIDATION_ERROR",
    );
    expectError(
      await request({ method: "GET", url: "/api/v1/books?page=0", headers: auth() }),
      400,
      "VALIDATION_ERROR",
    );
    expectError(
      await request({
        method: "GET",
        url: "/api/v1/home",
        headers: { ...auth(), "x-kid-id": "1,2" },
      }),
      403,
      "FORBIDDEN",
    );
    expectError(
      await request({
        method: "POST",
        url: "/api/v1/auth/kid",
        headers: auth(),
        payload: { kidId: kidA.id, pin: "abcd" },
      }),
      400,
      "VALIDATION_ERROR",
    );
    expectError(
      await request({
        method: "POST",
        url: "/api/v1/kids",
        headers: auth(),
        payload: { name: "Synthetic", birthYear: 2020, pin: "123" },
      }),
      400,
      "VALIDATION_ERROR",
    );

    await unlock();
    const logId = await openLog(bookEn);
    const headers = auth("parentA", kidA.id);
    expect(
      (
        await request({
          method: "PATCH",
          url: `/api/v1/logs/${logId}/progress`,
          headers,
          payload: { lastPage: 2, secondsSpent: 60 },
        })
      ).statusCode,
    ).toBe(204);
    const [before] = await database.db.select().from(readingLogs).where(eq(readingLogs.id, logId));
    for (const secondsSpent of [7201, 2_147_483_648, Number.MAX_SAFE_INTEGER + 1]) {
      expectError(
        await request({
          method: "PATCH",
          url: `/api/v1/logs/${logId}/progress`,
          headers,
          payload: { lastPage: 2, secondsSpent },
        }),
        400,
        "VALIDATION_ERROR",
      );
      expectError(
        await request({
          method: "POST",
          url: `/api/v1/logs/${logId}/complete`,
          headers,
          payload: { pagesRead: 2, secondsSpent },
        }),
        400,
        "VALIDATION_ERROR",
      );
    }
    const [after] = await database.db.select().from(readingLogs).where(eq(readingLogs.id, logId));
    expect(after).toEqual(before);
    const rewards = await database.db
      .select()
      .from(jobOutbox)
      .where(
        and(
          eq(jobOutbox.topic, "reading.reward"),
          eq(sql<string>`${jobOutbox.payload}->>'logId'`, String(logId)),
        ),
      );
    expect(rewards).toEqual([]);
  });
});
