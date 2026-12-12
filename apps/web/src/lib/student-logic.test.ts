import assert from "node:assert/strict";
import test from "node:test";
import type { ReadingLog } from "@linooks/contracts";
import {
  assignmentPercent,
  assignmentView,
  badgeLadder,
  countAssignments,
  dayKey,
  favoritesOf,
  filterAssignments,
  formatDay,
  hoursRead,
  isDayKey,
  kyLongDate,
  kyShortDate,
  logsOnDay,
  parseFavorites,
  recentBooks,
  stepDay,
  toggleFavorite,
  validDate,
} from "./student-logic";

const NOW = new Date("2026-12-12T08:00:00Z"); // 14:00 in Bishkek

test("missing, invalid and epoch dates never print Invalid Date or 1970", () => {
  for (const bad of [null, undefined, "", "not-a-date", "1970-01-01T00:00:00Z"]) {
    assert.equal(validDate(bad), null, String(bad));
    assert.equal(formatDay(bad, "en"), "—", String(bad));
    assert.equal(dayKey(bad), null, String(bad));
  }
  assert.match(formatDay("2026-12-11T10:00:00Z", "en"), /Dec/);
  assert.doesNotMatch(formatDay("2026-12-11T10:00:00Z", "ru"), /Invalid|1970/);
  assert.doesNotMatch(formatDay("2026-12-11T10:00:00Z", "ky"), /Invalid|1970/);
});

test("day keys follow the Bishkek calendar and step across month and year ends", () => {
  assert.equal(dayKey("2026-12-11T20:30:00Z"), "2026-12-12"); // already tomorrow in UTC+6
  assert.equal(stepDay("2026-12-31", 1), "2027-01-01");
  assert.equal(stepDay("2026-03-01", -1), "2026-02-28");
  assert.equal(isDayKey("2026-12-12"), true);
  assert.equal(isDayKey("2026-13-45"), false);
  assert.equal(isDayKey("12-12-2026"), false);
  assert.equal(isDayKey(null), false);
});

const assignment = (status: string, dueDate: string | null) =>
  ({ status, dueDate }) as Parameters<typeof assignmentView>[0];

test("one status rule drives views, counters and filters", () => {
  assert.equal(assignmentView(assignment("completed", "2026-01-01T00:00:00Z"), NOW), "completed");
  assert.equal(assignmentView(assignment("assigned", "2026-12-11T10:00:00Z"), NOW), "overdue");
  assert.equal(assignmentView(assignment("in_progress", "2026-12-11T10:00:00Z"), NOW), "overdue");
  assert.equal(assignmentView(assignment("assigned", "2026-12-12T01:00:00Z"), NOW), "pending"); // due today
  assert.equal(
    assignmentView(assignment("in_progress", "2026-12-20T00:00:00Z"), NOW),
    "in_progress",
  );
  assert.equal(assignmentView(assignment("assigned", null), NOW), "pending");
  assert.equal(assignmentView(assignment("assigned", "1970-01-01T00:00:00Z"), NOW), "pending");
  assert.equal(assignmentView(assignment("overdue", null), NOW), "overdue");

  const list = [
    assignment("completed", "2026-12-01T00:00:00Z"),
    assignment("in_progress", "2026-12-20T00:00:00Z"),
    assignment("assigned", "2026-12-18T00:00:00Z"),
    assignment("assigned", "2026-12-10T00:00:00Z"),
    assignment("assigned", null),
  ];
  const counts = countAssignments(list, NOW);
  assert.deepEqual(counts, {
    all: 5,
    completed: 1,
    in_progress: 1,
    pending: 2,
    overdue: 1,
  });
  assert.equal(counts.completed + counts.in_progress + counts.pending + counts.overdue, counts.all);
  assert.equal(filterAssignments(list, "overdue", NOW).length, counts.overdue);
  assert.equal(filterAssignments(list, "all", NOW).length, 5);
  // Soonest due first; no due date last.
  assert.equal(filterAssignments(list, "all", NOW).at(-1)?.dueDate, null);
});

test("assignment percent stays within 0-100 and survives empty totals", () => {
  assert.equal(assignmentPercent({ completed: 1, total: 4 }), 25);
  assert.equal(assignmentPercent({ completed: 9, total: 4 }), 100);
  assert.equal(assignmentPercent({ completed: -2, total: 4 }), 0);
  assert.equal(assignmentPercent({ completed: 1, total: 0 }), 0);
});

const log = (id: number, bookId: number, startedAt: string, completed = false): ReadingLog => ({
  id,
  bookId,
  title: `Book ${bookId}`,
  coverUrl: "https://example.test/c.png",
  mode: "read",
  pagesRead: 3,
  secondsSpent: 120,
  startedAt,
  finishedAt: completed ? startedAt : null,
  completed,
});

test("recent books keep the newest session per book and keep bad dates last", () => {
  const logs = [
    log(1, 7, "2026-12-01T10:00:00Z"),
    log(2, 8, "2026-12-10T10:00:00Z"),
    log(3, 7, "2026-12-11T10:00:00Z", true),
    log(4, 9, "1970-01-01T00:00:00Z"),
  ];
  const recent = recentBooks(logs);
  assert.deepEqual(
    recent.map((item) => item.id),
    [3, 2, 4],
  );
});

test("daily log shows only that day's sessions, newest first", () => {
  const logs = [
    log(1, 1, "2026-12-11T05:00:00Z"),
    log(2, 2, "2026-12-11T09:00:00Z"),
    log(3, 3, "2026-12-10T09:00:00Z"),
  ];
  assert.deepEqual(
    logsOnDay(logs, "2026-12-11").map((item) => item.id),
    [2, 1],
  );
  assert.deepEqual(logsOnDay(logs, "2026-12-09"), []);
});

test("badge ladder is earned from the child's own totals", () => {
  const none = badgeLadder({ pagesRead: 0, quizzesTaken: 0 });
  assert.equal(none.length, 6);
  assert.ok(none.every((badge) => !badge.earned));
  const some = badgeLadder({ pagesRead: 20, quizzesTaken: 5 });
  assert.deepEqual(
    some.map((badge) => badge.earned),
    [true, true, true, false, false, true],
  );
});

test("hours read ignores negative minutes and rounds to one decimal", () => {
  assert.equal(hoursRead([{ minutesRead: 90 }, { minutesRead: -30 }, { minutesRead: 15 }]), 1.8);
  assert.equal(hoursRead([]), 0);
});

test("favorites are isolated per profile and survive bad storage", () => {
  let map = toggleFavorite({}, "kid-1", 5);
  map = toggleFavorite(map, "kid-2", 9);
  assert.deepEqual(favoritesOf(map, "kid-1"), [5]);
  assert.deepEqual(favoritesOf(map, "kid-2"), [9]);
  map = toggleFavorite(map, "kid-1", 5);
  assert.deepEqual(favoritesOf(map, "kid-1"), []);
  assert.deepEqual(favoritesOf(map, "kid-2"), [9]);
  assert.deepEqual(favoritesOf(map, "nobody"), []);

  for (const raw of [null, "", "{", "[]", "42", '{"a":"x"}']) {
    assert.deepEqual(parseFavorites(raw), {}, String(raw));
  }
  assert.deepEqual(parseFavorites('{"kid-1":[3,"x",-1,2.5,7]}'), { "kid-1": [3, 7] });
});

test("Kyrgyz dates written by hand match the runtime's own Kyrgyz output", (t) => {
  // The hand-written tables exist for browsers without Kyrgyz data; where the runtime has it,
  // both must agree for every month and weekday, so the fallback never drifts from CLDR.
  if (Intl.DateTimeFormat.supportedLocalesOf(["ky"]).length === 0) {
    t.skip("this runtime has no Kyrgyz date data");
    return;
  }
  for (let offset = 0; offset < 366; offset += 1) {
    const date = new Date(Date.UTC(2026, 0, 1 + offset, 12));
    const key = date.toISOString().slice(0, 10);
    assert.equal(
      kyShortDate(key),
      new Intl.DateTimeFormat("ky", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(date),
      key,
    );
    assert.equal(
      kyLongDate(key),
      new Intl.DateTimeFormat("ky", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(date),
      key,
    );
  }
});
