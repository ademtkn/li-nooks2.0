import assert from "node:assert/strict";
import test from "node:test";
import { Assignment, KidReadingStats, ReadingLog, listResponse } from "@linooks/contracts";
import { badgeLadder, countAssignments, dayKey, logsOnDay, validDate } from "../lib/student-logic";
import { mockKidAssignments, mockKidLogs, mockKidStats } from "./student";

// The last three sit just after Bishkek midnight (UTC+6), the case that once pushed "today's"
// session onto yesterday.
for (const now of [
  new Date("2026-12-12T08:00:00Z"),
  new Date("2027-03-01T23:30:00Z"),
  new Date("2026-12-11T19:53:00Z"),
  new Date("2026-12-11T18:05:00Z"),
  new Date("2026-12-12T17:59:00Z"),
]) {
  test(`student mocks match the shared contract and stay valid at ${now.toISOString()}`, () => {
    const logs = listResponse(ReadingLog).parse(mockKidLogs(now)).data;
    const stats = KidReadingStats.parse(mockKidStats(now));
    const assignments = listResponse(Assignment).parse(mockKidAssignments(now)).data;

    assert.ok(logs.every((log) => validDate(log.startedAt) && log.pagesRead > 0));
    assert.ok(logs.every((log) => Date.parse(log.startedAt) <= now.getTime()));
    assert.equal(
      stats.pagesRead,
      logs.reduce((sum, log) => sum + log.pagesRead, 0),
    );
    assert.equal(stats.booksRead, logs.filter((log) => log.completed).length);
    const days = new Set(logs.map((log) => dayKey(log.startedAt)));
    // Today always has exactly one session, inside today and never in the future.
    const today = dayKey(now);
    assert.ok(today);
    const todays = logsOnDay(logs, today);
    assert.equal(todays.length, 1);
    const [first] = todays;
    assert.ok(first);
    if (first.finishedAt) {
      assert.ok(Date.parse(first.finishedAt) >= Date.parse(first.startedAt));
      assert.ok(Date.parse(first.finishedAt) <= now.getTime());
      assert.equal(dayKey(first.finishedAt), today);
    }
    // Daily stats use the same calendar days as the log.
    assert.ok(stats.daily.every((entry) => days.has(entry.date)));
    // The demo child has real gaps, so the empty day state is reachable.
    assert.ok(days.size < 23 && days.size > 10);

    const counts = countAssignments(assignments, now);
    assert.equal(counts.all, 6);
    assert.ok(counts.completed && counts.in_progress && counts.pending && counts.overdue);
    assert.equal(
      counts.completed + counts.in_progress + counts.pending + counts.overdue,
      counts.all,
    );
    assert.ok(assignments.some((item) => item.dueDate === null));

    const ladder = badgeLadder({ pagesRead: stats.pagesRead, quizzesTaken: stats.quizzesTaken });
    assert.equal(stats.badgesEarned, ladder.filter((b) => b.kind === "pages" && b.earned).length);
  });
}
