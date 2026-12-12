import assert from "node:assert/strict";
import { test } from "node:test";
import { BookUpsertRequest } from "@linooks/contracts";
import { StoreRequestError } from "./store-items";
import {
  createStudioTtsApi,
  studioAudioDuration,
  studioTtsErrorMessage,
  ttsStatusLabel,
} from "./studio-tts";

const jobId = "00000000-0000-4000-8000-000000000123";
const metadata = {
  ...BookUpsertRequest.parse({
    title: "Synthetic API target",
    languageId: 8,
    levelId: 4,
    ageRating: "6-8",
    categoryIds: [],
    topicIds: [],
    authorId: null,
    publisher: null,
    year: null,
    coverAssetKey: null,
    seriesId: null,
    status: "draft",
  }),
  id: 42,
  language: "en",
};
test("TTS targets an explicitly selected API book and posts only the frozen language request", async () => {
  const calls: { url: string; init: RequestInit | undefined }[] = [];
  const api = createStudioTtsApi(async (input, init) => {
    const url = String(input);
    calls.push({ url, init });
    if (url.endsWith("/pages")) return Response.json({ pages: [] });
    if (url.endsWith("/tts"))
      return Response.json(
        { jobId, status: "queued", downloadUrl: null, createdAt: "2026-12-11T00:00:00Z" },
        { status: 202 },
      );
    if (url.endsWith(jobId))
      return Response.json({
        jobId,
        status: "ready",
        downloadUrl: null,
        createdAt: "2026-12-11T00:00:00Z",
      });
    return Response.json(metadata);
  });
  assert.equal((await api.book(42)).title, metadata.title);
  assert.deepEqual(await api.pages(42), []);
  assert.equal((await api.enqueue(42, "en")).status, "queued");
  assert.equal((await api.status(42, jobId)).status, "ready");
  assert.equal(calls[2].url, "/api/studio/books/42/tts");
  assert.deepEqual(JSON.parse(String(calls[2].init?.body)), { language: "en" });
  assert.equal(calls[0].init?.credentials, "same-origin");
  assert.ok(Object.values(ttsStatusLabel).every(Boolean));
});
test("TTS input, malformed responses and upstream failures do not become a fake ready result", async () => {
  const api = createStudioTtsApi(async () =>
    Response.json({ error: { code: "CONFLICT", message: "stub disabled" } }, { status: 409 }),
  );
  await assert.rejects(api.enqueue(42, "en"));
  await assert.rejects(api.enqueue(42, "invalid"));
  await assert.rejects(api.book(-1));
  const malformed = createStudioTtsApi(async () => Response.json({ jobId, status: "ready" }));
  await assert.rejects(malformed.status(42, jobId));
});
test("TTS authentication failures expose reconnect, while temporary errors retain the session", async () => {
  let reconnects = 0;
  let status = 401;
  const api = createStudioTtsApi(
    async () =>
      status === 200
        ? Response.json(metadata)
        : Response.json(
            {
              error: {
                code:
                  status === 401 ? "UNAUTHENTICATED" : status === 403 ? "FORBIDDEN" : "CONFLICT",
                message: "Synthetic failure",
              },
            },
            { status },
          ),
    {
      onAuthenticationRequired: () => {
        reconnects++;
      },
    },
  );
  for (const failure of [401, 403]) {
    status = failure;
    await assert.rejects(
      api.book(42),
      (error: unknown) => error instanceof StoreRequestError && error.status === failure,
    );
  }
  assert.equal(reconnects, 2);
  status = 409;
  await assert.rejects(api.enqueue(42, "en"));
  assert.equal(reconnects, 2);
  // After the surrounding view reconnects, the same client resumes actual API reads.
  status = 200;
  assert.equal((await api.book(42)).id, 42);
  assert.equal(reconnects, 2);
  const offline = createStudioTtsApi(
    async () => {
      throw new Error("Synthetic connection loss");
    },
    {
      onAuthenticationRequired: () => {
        reconnects++;
      },
    },
  );
  await assert.rejects(
    offline.status(42, jobId),
    (error: unknown) => error instanceof StoreRequestError && error.code === "OFFLINE",
  );
  assert.equal(reconnects, 2);
});
test("polling and manual refresh share one snapshot including fresh ready audio", async () => {
  const calls: string[] = [];
  let ready = false;
  const api = createStudioTtsApi(async (input) => {
    const path = String(input);
    calls.push(path);
    if (path.endsWith("/pages"))
      return Response.json({
        pages: [
          {
            position: 1,
            imageUrl: "https://api.example.test/media/page.png?signature=synthetic",
            audioUrl: "https://api.example.test/media/tone.mp3?signature=fresh",
            audioDurationMs: 1071,
            highlightMarks: null,
            text: "Synthetic page",
          },
        ],
      });
    return Response.json({
      jobId,
      status: ready ? "ready" : "processing",
      downloadUrl: null,
      createdAt: "2026-12-11T00:00:00Z",
    });
  });
  const pending = await Promise.all([api.refresh(42, jobId), api.refresh(42, jobId)]);
  assert.equal(calls.length, 1);
  assert.ok(
    pending.every((snapshot) => snapshot.job.status === "processing" && snapshot.pages === null),
  );
  ready = true;
  const [automatic, manual] = await Promise.all([api.refresh(42, jobId), api.refresh(42, jobId)]);
  assert.equal(calls.length, 3);
  assert.equal(automatic.job.status, "ready");
  assert.equal(automatic.pages?.[0].audioDurationMs, 1071);
  assert.match(automatic.pages?.[0].audioUrl ?? "", /signature=fresh/);
  assert.deepEqual(automatic, manual);
});
test("concurrent enqueue taps share one write, and a failed write is never retried automatically", async () => {
  let calls = 0;
  const api = createStudioTtsApi(async () => {
    calls++;
    if (calls === 1) throw new Error("Synthetic offline");
    return Response.json(
      { jobId, status: "queued", downloadUrl: null, createdAt: "2026-12-11T00:00:00Z" },
      { status: 202 },
    );
  });
  const failed = await Promise.allSettled([api.enqueue(42, "en"), api.enqueue(42, "en")]);
  assert.ok(failed.every((result) => result.status === "rejected"));
  assert.equal(calls, 1);
  const next = await Promise.all([api.enqueue(42, "en"), api.enqueue(42, "en")]);
  assert.equal(calls, 2);
  assert.ok(next.every((result) => result.status === "queued"));
});
test("ready is not exposed before its signed page refresh succeeds, and retry can recover", async () => {
  let pageCalls = 0;
  const api = createStudioTtsApi(async (input) => {
    if (String(input).endsWith("/pages")) {
      if (++pageCalls === 1)
        return Response.json(
          { error: { code: "INTERNAL", message: "Synthetic outage" } },
          { status: 503 },
        );
      return Response.json({ pages: [] });
    }
    return Response.json({
      jobId,
      status: "ready",
      downloadUrl: null,
      createdAt: "2026-12-11T00:00:00Z",
    });
  });
  await assert.rejects(api.refresh(42, jobId));
  assert.equal((await api.refresh(42, jobId)).job.status, "ready");
  assert.equal(pageCalls, 2);
  assert.equal(studioAudioDuration(1071), "1,07 sn");
  assert.equal(studioAudioDuration(null), null);
  assert.equal(studioAudioDuration(-1), null);
  assert.doesNotMatch(studioTtsErrorMessage(new StoreRequestError("OFFLINE")), /Mağaza|fiyat/);
});
