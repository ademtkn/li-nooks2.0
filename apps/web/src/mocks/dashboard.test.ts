import assert from "node:assert/strict";
import { test } from "node:test";
import { TeacherDashboardStats } from "@linooks/contracts";
import { recentDailyActivity } from "../components/panels/dashboard-data";
import { mockDashboardDaily } from "./dashboard";
import { mockTeacherStats } from "./data";

test("daily demo data matches the shared contract and the displayed overview totals", () => {
  const stats = TeacherDashboardStats.parse({ ...mockTeacherStats, daily: mockDashboardDaily });
  for (const metric of ["booksRead", "pagesRead", "listenMinutes", "quizzesTaken"] as const) {
    assert.equal(
      stats.daily.reduce((total, day) => total + day[metric], 0),
      stats.totals[metric],
    );
  }
  // Daily active counts represent overlapping children, so they are never summed into a total.
  assert.ok(stats.daily.every((day) => day.kidsActive <= stats.totals.activeKids));
});

test("the 7-day period includes its calendar boundary and leaves the source data intact", () => {
  const source = [...mockDashboardDaily].reverse();
  const originalDates = source.map((day) => day.date);
  const result = recentDailyActivity(source, 7);
  assert.equal(result.length, 7);
  assert.equal(result[0].date, "2026-12-01");
  assert.equal(result.at(-1)?.date, "2026-12-07");
  assert.deepEqual(
    source.map((day) => day.date),
    originalDates,
  );
  assert.equal(recentDailyActivity(source, 14).length, 14);
});

test("the period uses calendar days rather than a fixed number of sparse records", () => {
  const sparse = [mockDashboardDaily[0], mockDashboardDaily[7], mockDashboardDaily[13]];
  assert.deepEqual(
    recentDailyActivity(sparse, 7).map((day) => day.date),
    ["2026-12-01", "2026-12-07"],
  );
  assert.deepEqual(recentDailyActivity([], 7), []);
});
