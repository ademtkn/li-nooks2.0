import assert from "node:assert/strict";
import test from "node:test";
import { type Assignment, ReadingLog } from "@linooks/contracts";
import { profileCopies } from "./copy";
import {
  assignmentCounts,
  assignmentState,
  formatInstant,
  localDayKey,
  logsOnDay,
  parseDayKey,
  progressPercent,
  readingHours,
  recentBooks,
  shiftDay,
  validInstant,
} from "./profile-utils";

test("profile and settings copy includes all three languages with matching placeholders", () => {
  const keys = Object.keys(profileCopies.en).sort();
  for (const copy of Object.values(profileCopies)) {
    assert.deepEqual(Object.keys(copy).sort(), keys);
    for (const key of keys) {
      const at = key as keyof typeof profileCopies.en;
      assert.ok(copy[at].trim());
      assert.deepEqual(
        [...copy[at].matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort(),
        [...profileCopies.en[at].matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort(),
      );
    }
  }
});
test("missing/invalid dates never become Invalid Date or an epoch assignment date", () => {
  for (const value of [null, undefined, 0, "", "0", "invalid", "1970-01-01T00:00:00Z"]) {
    assert.equal(validInstant(value), null);
    assert.doesNotMatch(formatInstant(value, "en"), /1970|Invalid Date/);
  }
  assert.equal(parseDayKey("2026-02-30"), null);
  assert.equal(parseDayKey("2026-13-01"), null);
  assert.equal(parseDayKey("2026-2-01"), null);
  assert.ok(parseDayKey("2028-02-29"));
  assert.equal(shiftDay("2028-02-28", 1), "2028-02-29");
  assert.equal(shiftDay("2026-12-31", 1), "2027-01-01");
});
test("local calendar navigation and reading buckets respect daylight-saving day boundaries", () => {
  const old = process.env.TZ;
  process.env.TZ = "America/New_York";
  try {
    assert.equal(shiftDay("2026-03-07", 1), "2026-03-08");
    assert.equal(shiftDay("2026-03-08", 1), "2026-03-09");
    assert.equal(localDayKey(new Date("2026-03-09T02:30:00Z")), "2026-03-08");
    const log = ReadingLog.parse({
      id: 1,
      bookId: 2,
      title: "Synthetic test record",
      coverUrl: "https://example.test/signed",
      mode: "read",
      pagesRead: 3,
      secondsSpent: 1800,
      startedAt: "2026-03-09T02:30:00Z",
      finishedAt: null,
      completed: false,
    });
    assert.equal(logsOnDay([log], "2026-03-08").length, 1);
    assert.equal(logsOnDay([log], "2026-03-09").length, 0);
    assert.equal(readingHours([log, { ...log, id: 2, mode: "listen", secondsSpent: 7200 }]), 0.5);
    assert.deepEqual(
      recentBooks([log, { ...log, id: 3, startedAt: "2026-03-10T00:00:00Z" }]).map((row) => row.id),
      [3],
    );
  } finally {
    if (old === undefined) Reflect.deleteProperty(process.env, "TZ");
    else process.env.TZ = old;
  }
});
test("assignment filters are mutually exclusive and a completed task remains completed after its due date", () => {
  const now = new Date("2026-12-12T12:00:00Z").getTime();
  const finished = { status: "completed", dueDate: "2026-12-01T00:00:00Z" } as Assignment;
  const pending = { status: "assigned", dueDate: null } as Assignment;
  const late = { status: "in_progress", dueDate: "2026-12-11T00:00:00Z" } as Assignment;
  const working = { status: "in_progress", dueDate: "2026-12-13T00:00:00Z" } as Assignment;
  assert.equal(assignmentState(finished, now), "completed");
  assert.equal(assignmentState(pending, now), "assigned");
  assert.equal(assignmentState(late, now), "overdue");
  const counts = assignmentCounts([finished, pending, late, working], now);
  assert.deepEqual(counts, { completed: 1, assigned: 1, in_progress: 1, overdue: 1 });
  assert.equal(
    Object.values(counts).reduce((sum, count) => sum + count, 0),
    4,
  );
  assert.equal(progressPercent(1, 0), null);
  assert.equal(progressPercent(200, 10), 100);
});
