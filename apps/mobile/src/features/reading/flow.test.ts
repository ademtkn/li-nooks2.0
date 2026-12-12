import assert from "node:assert/strict";
import { test } from "node:test";
import { ReadingLog } from "@linooks/contracts";
import type {
  QuizAttemptResult,
  QuizQuestionsPayload,
  SubmitQuizAttemptRequest,
} from "@linooks/contracts";
import { readingCopies } from "./copy";
import { createQuizFlow, createReadingFlow, readingResume, routeBookId, scoreStars } from "./flow";

const payload: QuizQuestionsPayload = {
  quiz: {
    id: 11,
    bookId: 3,
    title: "Synthetic quiz",
    questionCount: 2,
    points: 10,
    passingScore: 50,
  },
  questions: [
    {
      id: 1,
      position: 1,
      type: "multiple_choice",
      text: "Synthetic question",
      imageUrl: null,
      choices: [
        { id: 5, text: "Choice A" },
        { id: 6, text: "Choice B" },
      ],
    },
    {
      id: 2,
      position: 2,
      type: "true_false",
      text: "Synthetic statement",
      imageUrl: null,
      choices: [
        { id: 7, text: "True" },
        { id: 8, text: "False" },
      ],
    },
  ],
};
const serverResult: QuizAttemptResult = {
  attemptId: 19,
  scorePercent: 50,
  passed: true,
  correctCount: 1,
  totalQuestions: 2,
  pointsEarned: 5,
  coinsEarned: 3,
  newBadges: [],
};

test("reader commits final progress before completion and reuses only the server reward", async () => {
  const calls: string[] = [];
  let opens = 0;
  const flow = createReadingFlow({
    input: { kidId: 1, bookId: 3, mode: "read", source: "app" },
    pageCount: 3,
    api: {
      openLog: async () => {
        opens++;
        return { logId: 14 };
      },
      progressLog: async (id, input) => {
        assert.equal(id, 14);
        calls.push(`progress:${input.lastPage}:${input.secondsSpent}`);
      },
      completeLog: async (id, input) => {
        assert.equal(id, 14);
        calls.push(`complete:${input.pagesRead}`);
        return { coinsEarned: 2, pointsEarned: 0, newBadges: [] };
      },
    },
  });
  await Promise.all([flow.open(), flow.open()]);
  await assert.rejects(flow.complete(), /NOT_FINISHED/);
  flow.visit(3);
  flow.visit(2);
  flow.tick(9.8);
  const [first, duplicate] = await Promise.all([flow.complete(), flow.complete()]);
  assert.equal(opens, 1);
  assert.deepEqual(calls, ["progress:3:9", "complete:3"]);
  assert.equal(first.coinsEarned, 2);
  assert.deepEqual(first, duplicate);
  await flow.complete();
  assert.equal(calls.length, 2);
});
test("failed reading writes retain the same log for retry, and switching profiles stops later writes", async () => {
  let active = true;
  let attempts = 0;
  let complete = 0;
  let opens = 0;
  const flow = createReadingFlow({
    input: { kidId: 1, bookId: 3, mode: "read", source: "app" },
    pageCount: 1,
    isCurrent: () => active,
    api: {
      openLog: async () => {
        opens++;
        return { logId: 14 };
      },
      progressLog: async () => {
        if (++attempts === 1) throw new Error("Synthetic offline");
      },
      completeLog: async () => {
        complete++;
        return { coinsEarned: 0, pointsEarned: 0, newBadges: [] };
      },
    },
  });
  await assert.rejects(flow.complete(), /offline/);
  assert.equal(complete, 0);
  assert.equal((await flow.complete()).coinsEarned, 0);
  assert.equal(opens, 1);
  active = false;
  await assert.rejects(flow.progress(), /SCOPE_CHANGED/);
  assert.throws(() => flow.visit(1), /SCOPE_CHANGED/);
});
test("lost completion responses replay the same POST without PATCHing an already completed log", async () => {
  let committed = false;
  let patches = 0;
  let posts = 0;
  let opens = 0;
  const bodies: unknown[] = [];
  const flow = createReadingFlow({
    input: { kidId: 1, bookId: 3, mode: "read", source: "app" },
    pageCount: 3,
    api: {
      openLog: async () => {
        opens++;
        return { logId: 14 };
      },
      progressLog: async () => {
        // Model the real API's 409 after completion, not an impossible PATCH.
        if (committed) throw new Error("409 completed log");
        patches++;
      },
      completeLog: async (id, body) => {
        assert.equal(id, 14);
        bodies.push(body);
        posts++;
        committed = true;
        if (posts === 1) throw new Error("Synthetic response lost after commit");
        return { coinsEarned: 2, pointsEarned: 0, newBadges: [] };
      },
    },
  });
  flow.visit(3);
  flow.tick(12);
  await assert.rejects(flow.complete(), /response lost/);
  // Autosave and elapsed UI time cannot change a frozen completion retry.
  flow.tick(60);
  await flow.progress();
  const reward = await flow.complete();
  assert.equal(reward.coinsEarned, 2);
  assert.equal(opens, 1);
  assert.equal(patches, 1);
  assert.equal(posts, 2);
  assert.deepEqual(bodies, [
    { pagesRead: 3, secondsSpent: 12 },
    { pagesRead: 3, secondsSpent: 12 },
  ]);
});
const savedLog = ReadingLog.parse({
  id: 31,
  bookId: 3,
  title: "Synthetic saved reading",
  coverUrl: "https://example.test/signed",
  mode: "read",
  pagesRead: 2,
  secondsSpent: 40,
  startedAt: "2026-12-12T10:00:00Z",
  finishedAt: null,
  completed: false,
});
test("resume restores the server log, furthest page and cumulative duration without opening another log", async () => {
  let body: unknown;
  let active = true;
  const flow = createReadingFlow({
    input: { kidId: 1, bookId: 3, mode: "read", source: "app" },
    pageCount: 4,
    resume: savedLog,
    isCurrent: () => active,
    api: {
      openLog: async () => {
        throw new Error("Resume must not create another log");
      },
      progressLog: async (id, input) => {
        assert.equal(id, savedLog.id);
        body = input;
      },
      completeLog: async () => ({ coinsEarned: 0, pointsEarned: 0, newBadges: [] }),
    },
  });
  assert.deepEqual(await flow.open(), { logId: 31 });
  flow.visit(1);
  flow.tick(9);
  await flow.progress();
  assert.deepEqual(body, { lastPage: 2, secondsSpent: 49 });
  await assert.rejects(flow.complete(), /NOT_FINISHED/);
  active = false;
  await assert.rejects(flow.open(), /SCOPE_CHANGED/);
});
test("resume is selected from the current server list by book and mode; completed rereads start fresh", async () => {
  const finished = {
    ...savedLog,
    id: 32,
    completed: true,
    startedAt: "2026-12-12T11:00:00Z",
    finishedAt: "2026-12-12T11:10:00Z",
  };
  const listened = { ...savedLog, id: 33, mode: "listen" as const };
  assert.equal(readingResume([savedLog, listened], 3, "read")?.id, 31);
  assert.equal(readingResume([savedLog, listened], 3, "listen")?.id, 33);
  assert.equal(readingResume([savedLog, listened], 4, "read"), undefined);
  assert.equal(readingResume([savedLog, finished], 3, "read"), undefined);
  assert.equal(readingResume([], 3, "read"), undefined);
  let opened = 0;
  const api = {
    openLog: async () => ({ logId: ++opened }),
    progressLog: async () => {},
    completeLog: async () => ({ coinsEarned: 0, pointsEarned: 0, newBadges: [] }),
  };
  const input = { kidId: 1, bookId: 3, mode: "read" as const, source: "app" as const };
  const first = createReadingFlow({ input, pageCount: 1, api });
  await first.complete();
  const reread = createReadingFlow({
    input,
    pageCount: 1,
    api,
    resume: readingResume([savedLog, finished], 3, "read"),
  });
  await reread.complete();
  assert.equal(opened, 2);
  assert.throws(() => createReadingFlow({ input, pageCount: 4, api, resume: finished }), /INVALID/);
  assert.throws(() => createReadingFlow({ input, pageCount: 4, api, resume: listened }), /INVALID/);
  assert.throws(
    () => createReadingFlow({ input, pageCount: 4, api, resume: { ...savedLog, bookId: 9 } }),
    /INVALID/,
  );
});
test("quiz retries freeze answers, elapsed time and idempotency key; concurrent submits grant no local reward", async () => {
  let time = 0;
  const calls: { input: SubmitQuizAttemptRequest; key: string }[] = [];
  const flow = createQuizFlow({
    payload,
    attemptKey: "synthetic-attempt-1",
    now: () => time,
    submit: async (input, key) => {
      calls.push({ input, key });
      if (calls.length === 1) throw new Error("Synthetic offline");
      return serverResult;
    },
  });
  await assert.rejects(flow.submit(), /INCOMPLETE/);
  flow.choose(1, [5, 6]);
  flow.choose(2, [8]);
  time = 29_000;
  await assert.rejects(flow.submit(), /offline/);
  assert.throws(() => flow.choose(2, [7]), /ALREADY_SUBMITTED/);
  time = 90_000;
  const [result, duplicate] = await Promise.all([flow.submit(), flow.submit()]);
  assert.deepEqual(calls[0], calls[1]);
  assert.equal(calls.length, 2);
  assert.equal(calls[1].input.durationSec, 29);
  assert.equal(result.coinsEarned, serverResult.coinsEarned);
  assert.deepEqual(result, duplicate);
  assert.equal(result.scorePercent, 50);
  assert.equal(result.correctCount, 1);
});
test("quiz validates choice membership and drops stale profile responses", async () => {
  let active = true;
  let release: (value: QuizAttemptResult) => void = () => {};
  const flow = createQuizFlow({
    payload,
    attemptKey: "synthetic-attempt-2",
    isCurrent: () => active,
    submit: () =>
      new Promise((resolve) => {
        release = resolve;
      }),
  });
  assert.throws(() => flow.choose(1, [999]), /INVALID_CHOICE/);
  assert.throws(() => flow.choose(2, [7, 8]), /INVALID_CHOICE/);
  flow.choose(1, [5]);
  flow.choose(2, [7]);
  const pending = flow.submit();
  active = false;
  release(serverResult);
  await assert.rejects(pending, /SCOPE_CHANGED/);
});
test("all reading copy is localized and navigation never falls back to a sample book", () => {
  for (const locale of ["ky", "ru"] as const)
    assert.deepEqual(
      Object.keys(readingCopies[locale]).sort(),
      Object.keys(readingCopies.en).sort(),
    );
  for (const value of [undefined, "", "0", "-1", "book", "2147483648", "1e3"])
    assert.equal(routeBookId(value), null);
  assert.equal(routeBookId("34"), 34);
  assert.deepEqual([0, 1, 70, 100].map(scoreStars), [0, 1, 2, 3]);
});
