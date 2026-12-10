import assert from "node:assert/strict";
import test from "node:test";
import type { CompleteLogRequest, ProgressRequest } from "@linooks/contracts";
import { createReadingSession } from "./reading-session";
const reward = { pointsEarned: 7, coinsEarned: 3, newBadges: [] };
test("progress is serialized, monotonic and active time excludes background intervals", async () => {
  let clock = 0;
  const updates: ProgressRequest[] = [];
  const completions: CompleteLogRequest[] = [];
  const session = createReadingSession({
    bookId: 1,
    locale: "en",
    now: () => clock,
    transport: {
      openReading: async () => 77,
      progress: async (_id, input) => {
        updates.push(input);
      },
      complete: async (_id, input) => {
        completions.push(input);
        return reward;
      },
    },
  });
  clock = 5000;
  session.setActive(false);
  clock = 105000;
  session.setActive(true);
  clock = 108000;
  await Promise.all([session.progress(3), session.progress(2)]);
  assert.deepEqual(
    updates.map((input) => input.lastPage),
    [3, 3],
  );
  assert.deepEqual(
    updates.map((input) => input.secondsSpent),
    [8, 8],
  );
  assert.deepEqual(await session.complete(4), reward);
  assert.equal(completions[0].secondsSpent, 8);
});
test("completion coalesces double clicks and its failed retry retains log, time and payload", async () => {
  let clock = 9000;
  const calls: { id: number; input: CompleteLogRequest }[] = [];
  let first = true;
  let serverCompleted = false;
  let opens = 0;
  const session = createReadingSession({
    bookId: 1,
    locale: "en",
    now: () => clock,
    transport: {
      openReading: async () => {
        opens++;
        return 77;
      },
      progress: async () => {
        if (serverCompleted) throw new Error("409 completed logs reject progress");
      },
      complete: async (id, input) => {
        calls.push({ id, input: { ...input } });
        serverCompleted = true;
        if (first) {
          first = false;
          throw new TypeError("response lost");
        }
        return reward;
      },
    },
  });
  clock = 19000;
  const a = session.complete(4);
  const b = session.complete(4);
  assert.equal(a, b);
  await assert.rejects(a);
  clock = 99000;
  assert.deepEqual(await session.complete(4), reward);
  assert.deepEqual(calls, [
    { id: 77, input: { pagesRead: 4, secondsSpent: 10 } },
    { id: 77, input: { pagesRead: 4, secondsSpent: 10 } },
  ]);
  await session.complete(4);
  await session.progress(1);
  assert.equal(calls.length, 2);
  assert.equal(opens, 1);
});
