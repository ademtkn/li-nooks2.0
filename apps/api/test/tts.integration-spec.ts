import { randomUUID } from "node:crypto";
import { readdir, rm } from "node:fs/promises";
import { resolve } from "node:path";
import { ApiError, BookPage, ExportJob, LoginResponse } from "@linooks/contracts";
import { ConfigService } from "@nestjs/config";
import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { and, eq, sql } from "drizzle-orm";
import type { InjectOptions } from "fastify";
import { DatabaseService } from "../src/database/database.service";
import { bookPages, jobOutbox, ttsJobs } from "../src/database/schema";
import { JobsService } from "../src/infrastructure/jobs.service";
import { QueueService } from "../src/infrastructure/queue.service";
import { AdminBookMetadata } from "../src/modules/books/admin-books.dto";
import { MediaService } from "../src/modules/media/media.service";
import { PollyStubProvider } from "../src/modules/tts/polly-stub.provider";
import { TtsService } from "../src/modules/tts/tts.service";
import { CONTENT_TEST_IP, ContentFixture, pageMultipart } from "./content-fixture";

const keys = [
  "MEDIA_DIRECTORY",
  "MEDIA_STORAGE",
  "TTS_STUB_ENABLED",
  "RATE_LIMIT_MAX",
  "RATE_LIMIT_AUTH_MAX",
] as const;
describe("TTS stub HTTP and dedicated BullMQ worker", () => {
  let app: NestFastifyApplication;
  let fixture: ContentFixture;
  let database: DatabaseService;
  let queues: QueueService;
  let jobs: JobsService;
  let provider: PollyStubProvider;
  let authorization = "";
  let teacherAuthorization = "";
  let readyBook = 0;
  const jobIds: string[] = [];
  const previous = new Map(keys.map((key) => [key, process.env[key]]));
  const directory = resolve(__dirname, "../.runtime/test-tts", randomUUID());
  const request = (
    method: "GET" | "POST",
    url: string,
    payload?: InjectOptions["payload"],
    headers: Record<string, string> = {},
  ) =>
    app.inject({
      method,
      url,
      remoteAddress: CONTENT_TEST_IP,
      headers: { authorization, ...headers },
      ...(payload === undefined ? {} : { payload }),
    });
  async function createDraft(withExisting = false) {
    const created = await request(
      "POST",
      "/api/v1/admin/books",
      fixture.metadata(fixture.languageEn, "TTS synthetic fixture"),
    );
    expect(created.statusCode).toBe(201);
    const id = created.json().id as number;
    fixture.bookIds.push(id);
    for (const position of [1, 2, 3]) {
      const multipart = pageMultipart(position, withExisting && position === 1);
      const upload = await request(
        "POST",
        `/api/v1/admin/books/${id}/pages`,
        multipart.payload,
        multipart.headers,
      );
      expect(upload.statusCode).toBe(201);
    }
    return id;
  }
  async function enqueue(id: number) {
    const response = await request("POST", `/api/v1/admin/books/${id}/pages/tts`, {
      language: "en",
    });
    expect(response.statusCode).toBe(202);
    const job = ExportJob.parse(response.json());
    jobIds.push(job.jobId);
    expect(job.status).toBe("queued");
    await jobs.dispatchOnce();
    return job;
  }
  async function until(id: number, jobId: string, status: "ready" | "failed") {
    for (let index = 0; index < 180; index++) {
      const response = await request("GET", `/api/v1/admin/books/${id}/pages/tts/${jobId}`);
      expect(response.statusCode).toBe(200);
      const job = ExportJob.parse(response.json());
      if (job.status === status) return job;
      if (job.status === "failed" && status === "ready")
        throw new Error("Synthetic TTS fixture failed");
      await new Promise((done) => setTimeout(done, 50));
    }
    throw new Error("TTS status timed out");
  }
  async function intent(jobId: string) {
    const [row] = await database.db
      .select()
      .from(jobOutbox)
      .where(and(eq(jobOutbox.topic, "book.tts"), sql`${jobOutbox.payload}->>'jobId' = ${jobId}`));
    if (!row) throw new Error("Synthetic TTS outbox intent missing");
    return row;
  }
  beforeAll(async () => {
    process.env.MEDIA_DIRECTORY = directory;
    process.env.MEDIA_STORAGE = "local";
    process.env.TTS_STUB_ENABLED = "true";
    process.env.RATE_LIMIT_MAX = "10000";
    process.env.RATE_LIMIT_AUTH_MAX = "1000";
    const { createApplication } = await import("../src/application");
    app = await createApplication({ logger: false });
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
    database = app.get(DatabaseService);
    queues = app.get(QueueService);
    jobs = app.get(JobsService);
    provider = app.get(PollyStubProvider);
    fixture = new ContentFixture(database, app.get(MediaService));
    await fixture.seed();
    for (const account of ["admin", "teacher"] as const) {
      const response = await app.inject({
        method: "POST",
        url: "/api/v1/auth/login",
        remoteAddress: CONTENT_TEST_IP,
        payload: { username: fixture.account(account).username, password: fixture.password },
      });
      const session = LoginResponse.parse(response.json());
      if (account === "admin") authorization = `Bearer ${session.accessToken}`;
      else teacherAuthorization = `Bearer ${session.accessToken}`;
    }
  });
  afterAll(async () => {
    try {
      if (queues) {
        await queues.ttsQueue.resume();
        const queued = await queues.ttsQueue.getJobs(
          ["completed", "failed", "wait", "delayed"],
          0,
          -1,
        );
        for (const job of queued) if (jobIds.includes(job.data.jobId)) await job.remove();
      }
      if (fixture) await fixture.cleanup(queues);
    } finally {
      await app?.close();
      await rm(directory, { recursive: true, force: true });
      for (const key of keys) {
        const value = previous.get(key);
        if (value === undefined) Reflect.deleteProperty(process.env, key);
        else process.env[key] = value;
      }
    }
  });
  it("keeps stub generation opt-in and admin-only", async () => {
    const id = await createDraft();
    app.get(ConfigService).set("TTS_STUB_ENABLED", false);
    const disabled = await request("POST", `/api/v1/admin/books/${id}/pages/tts`, {
      language: "en",
    });
    expect(disabled.statusCode).toBe(409);
    ApiError.parse(disabled.json());
    app.get(ConfigService).set("TTS_STUB_ENABLED", true);
    const forbidden = await request(
      "POST",
      `/api/v1/admin/books/${id}/pages/tts`,
      { language: "en" },
      { authorization: teacherAuthorization },
    );
    expect(forbidden.statusCode).toBe(403);
  });
  it("reads actual draft metadata and signed pages only for admins", async () => {
    const id = await createDraft();
    const metadata = await request("GET", `/api/v1/admin/books/${id}`);
    expect(metadata.statusCode).toBe(200);
    expect(AdminBookMetadata.parse(metadata.json())).toMatchObject({
      id,
      title: expect.stringContaining("TTS synthetic fixture"),
      language: "en",
      status: "draft",
    });
    const pages = await request("GET", `/api/v1/admin/books/${id}/pages`);
    expect(pages.statusCode).toBe(200);
    expect(BookPage.array().parse(pages.json().pages)).toHaveLength(3);
    for (const path of [`/api/v1/admin/books/${id}`, `/api/v1/admin/books/${id}/pages`]) {
      const forbidden = await request("GET", path, undefined, {
        authorization: teacherAuthorization,
      });
      expect(forbidden.statusCode).toBe(403);
    }
    const missing = await request("GET", `/api/v1/admin/books/${id}/pages/tts/${randomUUID()}`);
    expect(missing.statusCode).toBe(404);
    ApiError.parse(missing.json());
  });
  it("persists queued/processing/ready, serves private test tones, preserves uploads and is idempotent", async () => {
    readyBook = await createDraft(true);
    const before = await database.db
      .select()
      .from(bookPages)
      .where(eq(bookPages.bookId, readyBook));
    await queues.ttsQueue.pause();
    let release = () => {};
    let entered = () => {};
    const gate = new Promise<void>((done) => {
      release = done;
    });
    const started = new Promise<void>((done) => {
      entered = done;
    });
    const original = provider.synthesize.bind(provider);
    const spy = jest.spyOn(provider, "synthesize").mockImplementation(async (text, language) => {
      entered();
      await gate;
      return original(text, language);
    });
    let queued: ExportJob | undefined;
    try {
      queued = await enqueue(readyBook);
      await queues.ttsQueue.resume();
      await started;
      const processing = await request(
        "GET",
        `/api/v1/admin/books/${readyBook}/pages/tts/${queued.jobId}`,
      );
      expect(ExportJob.parse(processing.json()).status).toBe("processing");
    } finally {
      release();
      spy.mockRestore();
    }
    if (!queued) throw new Error("Synthetic TTS job was not queued");
    const ready = await until(readyBook, queued.jobId, "ready");
    expect(ready.downloadUrl).toBeNull();
    const pagesResponse = await request("GET", `/api/v1/admin/books/${readyBook}/pages`);
    expect(pagesResponse.statusCode).toBe(200);
    const pages = BookPage.array().parse(pagesResponse.json().pages);
    expect(pages).toHaveLength(3);
    expect(pages.every((page) => page.audioUrl)).toBe(true);
    expect(pages[1].audioDurationMs).toBe(1071);
    expect(pages[1].highlightMarks).toBeNull();
    const after = await database.db.select().from(bookPages).where(eq(bookPages.bookId, readyBook));
    expect(after.find((page) => page.position === 1)?.audioKey).toBe(
      before.find((page) => page.position === 1)?.audioKey,
    );
    const url = new URL(pages[1].audioUrl as string);
    const audio = await app.inject({ method: "GET", url: url.pathname + url.search });
    expect(audio.statusCode).toBe(200);
    expect(audio.headers["content-type"]).toContain("audio/mpeg");
    expect(audio.rawPayload.length).toBeGreaterThan(1000);
    expect((await app.inject({ method: "GET", url: url.pathname })).statusCode).toBe(403);
    await app.get(TtsService).process(queued.jobId, readyBook);
    const repeated = await database.db
      .select()
      .from(bookPages)
      .where(eq(bookPages.bookId, readyBook));
    expect(repeated.map((page) => page.audioKey)).toEqual(after.map((page) => page.audioKey));
  });
  it("does not replace existing audio when a new stub job has no missing pages", async () => {
    const before = await database.db
      .select()
      .from(bookPages)
      .where(eq(bookPages.bookId, readyBook));
    const spy = jest.spyOn(provider, "synthesize");
    try {
      const job = await enqueue(readyBook);
      await until(readyBook, job.jobId, "ready");
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
    const after = await database.db.select().from(bookPages).where(eq(bookPages.bookId, readyBook));
    expect(after.map((page) => [page.audioKey, page.audioDurationMs])).toEqual(
      before.map((page) => [page.audioKey, page.audioDurationMs]),
    );
  });
  it("fails a stale queued page snapshot without adding audio", async () => {
    const id = await createDraft();
    await queues.ttsQueue.pause();
    const job = await enqueue(id);
    await database.db
      .update(bookPages)
      .set({ text: "Synthetic changed after queueing" })
      .where(eq(bookPages.bookId, id));
    await queues.ttsQueue.resume();
    await until(id, job.jobId, "failed");
    const pages = await database.db.select().from(bookPages).where(eq(bookPages.bookId, id));
    expect(pages.every((page) => page.audioKey === null)).toBe(true);
  });
  it("retries infrastructure errors then fails atomically and removes staged private audio", async () => {
    const id = await createDraft();
    const original = provider.synthesize.bind(provider);
    const spy = jest
      .spyOn(provider, "synthesize")
      .mockImplementation((text, language) =>
        text.includes("page 2")
          ? Promise.reject(new Error("Synthetic provider outage"))
          : original(text, language),
      );
    try {
      const job = await enqueue(id);
      await until(id, job.jobId, "failed");
    } finally {
      spy.mockRestore();
    }
    const pages = await database.db.select().from(bookPages).where(eq(bookPages.bookId, id));
    expect(pages.every((page) => page.audioKey === null)).toBe(true);
    expect(
      (await readdir(directory)).filter((name) => name.startsWith(`tts-stub-b${id}-`)),
    ).toEqual([]);
  });
  it("status reconciles terminal queue failure when domain failure could not be persisted", async () => {
    const id = await createDraft();
    const service = app.get(TtsService);
    const spy = jest
      .spyOn(service, "process")
      .mockRejectedValue(new Error("Synthetic DB failure before any domain write"));
    let job: ExportJob | undefined;
    try {
      job = await enqueue(id);
      await until(id, job.jobId, "failed");
    } finally {
      spy.mockRestore();
    }
    if (!job) throw new Error("Synthetic TTS job not queued");
    const delivery = await intent(job.jobId);
    const queued = await queues.ttsQueue.getJob(`outbox-${delivery.id}`);
    expect(await queued?.getState()).toBe("failed");
    const pages = await database.db.select().from(bookPages).where(eq(bookPages.bookId, id));
    expect(pages.every((page) => page.audioKey === null)).toBe(true);
    // Even an accidental replay of this terminal job cannot resurrect it or write audio.
    expect((await service.process(job.jobId, id)).status).toBe("failed");
  });
  it("restart recovery redelivers a lost Redis job once through its original outbox ID", async () => {
    const id = await createDraft();
    await queues.ttsQueue.pause();
    const job = await enqueue(id);
    const delivery = await intent(job.jobId);
    const queued = await queues.ttsQueue.getJob(`outbox-${delivery.id}`);
    expect(queued).toBeDefined();
    await queued?.remove();
    await database.db
      .update(ttsJobs)
      .set({ status: "processing" })
      .where(eq(ttsJobs.id, job.jobId));
    await app.get(TtsService).recover();
    expect((await intent(job.jobId)).deliveredAt).toBeNull();
    await jobs.dispatchOnce();
    const restored = await queues.ttsQueue.getJob(`outbox-${delivery.id}`);
    expect(restored?.id).toBe(queued?.id);
    expect((await intent(job.jobId)).attempts).toBe(delivery.attempts + 1);
    await queues.ttsQueue.resume();
    await until(id, job.jobId, "ready");
  });
  it("does not give a lost queue job an unlimited delivery budget", async () => {
    const id = await createDraft();
    await queues.ttsQueue.pause();
    const job = await enqueue(id);
    const delivery = await intent(job.jobId);
    const queued = await queues.ttsQueue.getJob(`outbox-${delivery.id}`);
    await queued?.remove();
    await database.db.update(jobOutbox).set({ attempts: 10 }).where(eq(jobOutbox.id, delivery.id));
    await app.get(TtsService).recover();
    const response = await request("GET", `/api/v1/admin/books/${id}/pages/tts/${job.jobId}`);
    expect(ExportJob.parse(response.json()).status).toBe("failed");
    expect((await intent(job.jobId)).deliveredAt).not.toBeNull();
    expect(await queues.ttsQueue.getJob(`outbox-${delivery.id}`)).toBeUndefined();
    await queues.ttsQueue.resume();
  });
});
