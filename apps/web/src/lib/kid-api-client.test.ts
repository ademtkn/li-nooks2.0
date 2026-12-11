import assert from "node:assert/strict";
import test from "node:test";
import { KidProfile, LoginResponse, QuizAttemptResult, ReadingLog } from "@linooks/contracts";
import { mockQuizPayload } from "../mocks/quiz";
import { mockReaderBook, mockReaderPages } from "../mocks/reader";
import { KidApiError, createKidApiClient } from "./kid-api-client";
import { createReadingSession } from "./reading-session";

const parent = LoginResponse.parse({
  accessToken: "synthetic-access-token",
  refreshToken: "synthetic-refresh-token",
  user: {
    id: "00000000-0000-4000-8000-000000000011",
    role: "parent",
    name: "Synthetic Parent",
    email: null,
    locale: "en",
  },
});
const kid = KidProfile.parse({
  id: 7,
  name: "Synthetic Reader",
  avatarUrl: null,
  wallpaperUrl: null,
  birthYear: 2017,
  levelCode: "L1",
  classCode: null,
  coins: 0,
  streakDays: 0,
  createdAt: "2026-12-01T12:00:00Z",
});
const pageMeta = { page: 1, perPage: 100, total: 1, totalPages: 1 };
const historyLog = ReadingLog.parse({
  id: 77,
  bookId: 1,
  title: "Synthetic story",
  coverUrl: "https://media.example.test/signed-cover?expires=1",
  mode: "read",
  pagesRead: 2,
  secondsSpent: 12,
  startedAt: "2026-12-10T12:00:00Z",
  finishedAt: null,
  completed: false,
});
const serverResult = QuizAttemptResult.parse({
  attemptId: 91,
  scorePercent: 33,
  passed: false,
  correctCount: 1,
  totalQuestions: 3,
  pointsEarned: 17,
  coinsEarned: 9,
  newBadges: [],
});
function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
type Call = { url: string; init: RequestInit; headers: Headers; body: unknown };
function harness(handler?: (call: Call) => Promise<Response> | Response | undefined) {
  const calls: Call[] = [];
  const fetcher: typeof fetch = async (input, init = {}) => {
    const url = String(input);
    const headers = new Headers(init.headers);
    const body = typeof init.body === "string" ? JSON.parse(init.body) : undefined;
    const call = { url, init, headers, body };
    calls.push(call);
    const custom = handler?.(call);
    if (custom) return custom;
    if (url.endsWith("/auth/login")) return json(parent);
    if (url.includes("/kids?")) return json({ data: [kid], meta: pageMeta });
    if (url.endsWith("/auth/kid")) return new Response(null, { status: 204 });
    if (url.endsWith("/auth/logout")) return new Response(null, { status: 204 });
    throw new Error(`Unexpected test path ${url}`);
  };
  const client = createKidApiClient({ baseUrl: "https://api.example.test/api/v1", fetcher });
  const unlock = async () => {
    await client.signIn({ username: "synthetic-parent", password: "synthetic-password" }, "en");
    await client.unlock(kid.id, "4321", "en");
  };
  return { client, calls, unlock };
}
const hasCode = (code: string) => (error: unknown) =>
  error instanceof KidApiError && error.code === code;

test("connected session requires a parent and verified owned child; public snapshots contain no credentials", async () => {
  const { client, calls, unlock } = harness((call) =>
    call.url.endsWith("/home") ? json({ greetingName: kid.name, sections: [] }) : undefined,
  );
  await assert.rejects(client.book(1, "en"), hasCode("UNAUTHENTICATED"));
  assert.equal(calls.length, 0);
  await unlock();
  const state = client.getSnapshot();
  assert.equal(state.status, "ready");
  assert.equal(state.kid?.id, kid.id);
  assert.doesNotMatch(
    JSON.stringify(state),
    /synthetic-access-token|synthetic-refresh-token|synthetic-password|4321/,
  );
  assert.equal(client.getServerSnapshot().status, "signed-out");
  await client.home("ky");
  const request = calls.at(-1);
  assert.ok(request);
  assert.equal(request.headers.get("Authorization"), `Bearer ${parent.accessToken}`);
  assert.equal(request.headers.get("X-Kid-Id"), String(kid.id));
  assert.equal(request.headers.get("Accept-Language"), "ky");
  assert.equal(request.init.credentials, "omit");
  assert.equal(request.init.cache, "no-store");
  assert.equal(request.init.redirect, "error");
  assert.ok(!request.url.includes(parent.accessToken));
});
test("an account role or foreign profile cannot become a connected child context", async () => {
  const nonParent = harness((call) =>
    call.url.endsWith("/auth/login")
      ? json({ ...parent, user: { ...parent.user, role: "teacher" } })
      : undefined,
  );
  await assert.rejects(
    nonParent.client.signIn({ username: "synthetic", password: "synthetic-password" }, "en"),
    hasCode("FORBIDDEN"),
  );
  assert.equal(nonParent.client.getSnapshot().status, "signed-out");
  const { client, calls } = harness();
  await client.signIn({ username: "synthetic", password: "synthetic-password" }, "en");
  const before = calls.length;
  await assert.rejects(client.unlock(999, "4321", "en"), hasCode("FORBIDDEN"));
  assert.equal(calls.length, before);
  await assert.rejects(client.pages(1, "en"), hasCode("FORBIDDEN"));
});
test("401 clears parent token and child data instead of silently falling back to practice data", async () => {
  const { client, unlock, calls } = harness((call) =>
    call.url.endsWith("/home")
      ? json({ error: { code: "UNAUTHENTICATED", message: "private server detail" } }, 401)
      : undefined,
  );
  await unlock();
  await assert.rejects(client.home("en"), hasCode("UNAUTHENTICATED"));
  assert.equal(client.getSnapshot().status, "signed-out");
  assert.deepEqual(client.getSnapshot().kids, []);
  assert.equal(client.getSnapshot().kid, null);
  const count = calls.length;
  await assert.rejects(client.book(1, "en"), hasCode("UNAUTHENTICATED"));
  assert.equal(calls.length, count);
});
test("a late response from a previous session is discarded without clearing a newly signed-in session", async () => {
  let release: ((response: Response) => void) | undefined;
  const { client, unlock } = harness((call) =>
    call.url.endsWith("/home")
      ? new Promise<Response>((resolve) => {
          release = resolve;
        })
      : undefined,
  );
  await unlock();
  const old = client.home("en");
  await unlock();
  assert.ok(release);
  release(json({ error: { code: "UNAUTHENTICATED", message: "old session" } }, 401));
  await assert.rejects(old, (error) => error instanceof KidApiError && error.kind === "context");
  assert.equal(client.getSnapshot().status, "ready");
});
test("network and malformed-response failures stay explicit; contract defaults are applied", async () => {
  const { client, unlock } = harness((call) => {
    if (call.url.endsWith("/books/1")) {
      const book = mockReaderBook(1);
      assert.ok(book);
      const { rating, ...withoutDefault } = book;
      return json(withoutDefault);
    }
    if (call.url.endsWith("/books/2")) return json({ bad: "shape" });
    if (call.url.endsWith("/books/3")) throw new TypeError("socket offline");
  });
  await unlock();
  assert.equal((await client.book(1, "en")).rating, 0);
  await assert.rejects(
    client.book(2, "en"),
    (error) => error instanceof KidApiError && error.kind === "response",
  );
  await assert.rejects(
    client.book(3, "en"),
    (error) => error instanceof KidApiError && error.kind === "offline",
  );
});
test("signed pages and quiz choices are parsed, ordered and never expose extra correctness fields", async () => {
  const { client, unlock } = harness((call) => {
    if (call.url.endsWith("/books/1/pages"))
      return json({ pages: mockReaderPages(1, "https://media.example.test") });
    if (call.url.endsWith("/books/2/pages"))
      return json({
        pages: [{ ...mockReaderPages(1, "https://media.example.test")?.[0], position: 2 }],
      });
    if (call.url.endsWith("/books/1/quiz")) {
      const payload = mockQuizPayload(1);
      assert.ok(payload);
      return json({
        ...payload,
        questions: payload.questions.map((question) => ({
          ...question,
          choices: question.choices.map((choice) => ({
            ...choice,
            is_correct: true,
            isCorrect: true,
          })),
        })),
      });
    }
  });
  await unlock();
  assert.equal((await client.pages(1, "en")).length, 4);
  await assert.rejects(
    client.pages(2, "en"),
    (error) => error instanceof KidApiError && error.kind === "response",
  );
  assert.doesNotMatch(JSON.stringify(await client.quiz(1, "en")), /is_correct|isCorrect/);
});
test("quiz retries preserve the caller's attempt key/body and render only the server result", async () => {
  const { client, unlock, calls } = harness((call) =>
    call.url.endsWith("/quiz-attempts") ? json(serverResult) : undefined,
  );
  await unlock();
  const payload = mockQuizPayload(1);
  assert.ok(payload);
  const input = {
    quizId: payload.quiz.id,
    answers: payload.questions.map((question) => ({
      questionId: question.id,
      choiceIds: [question.choices[0].id],
    })),
    durationSec: 8,
  };
  assert.deepEqual(await client.submitQuiz(input, "ru", "synthetic-attempt-key"), serverResult);
  assert.deepEqual(await client.submitQuiz(input, "ru", "synthetic-attempt-key"), serverResult);
  const submitted = calls.filter((call) => call.url.endsWith("/quiz-attempts"));
  assert.equal(submitted.length, 2);
  assert.equal(
    submitted[0].headers.get("Idempotency-Key"),
    submitted[1].headers.get("Idempotency-Key"),
  );
  assert.deepEqual(submitted[0].body, submitted[1].body);
  assert.doesNotMatch(JSON.stringify(submitted[0].body), /isCorrect|coinsEarned|scorePercent/);
});
test("reading open coalesces mounts and reuses an unfinished owned reading", async () => {
  const { client, unlock, calls } = harness((call) =>
    call.url.includes("/kids/7/logs?") ? json({ data: [historyLog], meta: pageMeta }) : undefined,
  );
  await unlock();
  const a = client.openReading(1, "en");
  const b = client.openReading(1, "en");
  assert.equal(a, b);
  assert.equal(await a, 77);
  assert.equal(calls.filter((call) => call.url.endsWith("/logs/open")).length, 0);
});
test("lost open response recovers the committed log from owned history on explicit retry", async () => {
  let created = false;
  const { client, unlock, calls } = harness((call) => {
    if (call.url.includes("/kids/7/logs?"))
      return json({
        data: created ? [historyLog] : [],
        meta: { ...pageMeta, total: created ? 1 : 0 },
      });
    if (call.url.endsWith("/logs/open")) {
      created = true;
      throw new TypeError("response lost after commit");
    }
  });
  await unlock();
  await assert.rejects(
    client.openReading(1, "en"),
    (error) => error instanceof KidApiError && error.kind === "offline",
  );
  assert.equal(await client.openReading(1, "en"), 77);
  assert.equal(calls.filter((call) => call.url.endsWith("/logs/open")).length, 1);
});

test("queued reader writes cannot adopt the next selected child's session context", async () => {
  const { client, unlock, calls } = harness();
  await unlock();
  const transport = client.readingTransport();
  client.chooseAnotherKid();
  await client.unlock(kid.id, "4321", "en");
  const before = calls.length;
  await assert.rejects(
    transport.progress(77, { lastPage: 2 }, "en"),
    (error) => error instanceof KidApiError && error.kind === "context",
  );
  assert.equal(calls.length, before);
});

test("a completed read is evicted for a deliberate reread while the original session stays completed", async () => {
  const records: ReadingLog[] = [];
  let nextLogId = 77;
  let rejectedCompletedProgress = 0;
  const { client, unlock, calls } = harness((call) => {
    if (call.url.includes("/kids/7/logs?"))
      return json({ data: records, meta: { ...pageMeta, total: records.length } });
    if (call.url.endsWith("/logs/open")) {
      const id = nextLogId++;
      records.unshift({ ...historyLog, id, pagesRead: 0, secondsSpent: 0 });
      return json({ logId: id }, 201);
    }
    const match = call.url.match(/\/logs\/(\d+)\/(progress|complete)$/);
    if (match) {
      const record = records.find((row) => row.id === Number(match[1]));
      assert.ok(record);
      if (match[2] === "progress") {
        if (record.completed) {
          rejectedCompletedProgress++;
          return json({ error: { code: "CONFLICT", message: "Completed log" } }, 409);
        }
        return new Response(null, { status: 204 });
      }
      record.completed = true;
      return json({ pointsEarned: 0, coinsEarned: 2, newBadges: [] });
    }
  });
  await unlock();
  const first = createReadingSession({
    bookId: 1,
    locale: "en",
    transport: client.readingTransport(),
  });
  await first.progress(4);
  await first.complete(4);
  await first.complete(4);
  const second = createReadingSession({
    bookId: 1,
    locale: "en",
    transport: client.readingTransport(),
  });
  await second.progress(1);
  await second.complete(4);
  assert.deepEqual(
    records.map((row) => row.id),
    [78, 77],
  );
  assert.equal(calls.filter((call) => call.url.endsWith("/logs/open")).length, 2);
  assert.equal(rejectedCompletedProgress, 0);
});
test("a delayed sign-out cannot clear a newer parent login and verified child", async () => {
  let release: ((response: Response) => void) | undefined;
  const { client, unlock } = harness((call) =>
    call.url.endsWith("/auth/logout")
      ? new Promise<Response>((resolve) => {
          release = resolve;
        })
      : undefined,
  );
  await unlock();
  const logout = client.signOut("en").catch((error: unknown) => error);
  await unlock();
  assert.ok(release);
  release(new Response(null, { status: 204 }));
  const result = await logout;
  assert.ok(result instanceof KidApiError && result.kind === "context");
  assert.equal(client.getSnapshot().status, "ready");
  assert.equal(client.getSnapshot().kid?.id, kid.id);
});
