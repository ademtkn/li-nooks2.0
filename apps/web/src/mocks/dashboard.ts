import { DailyActivity } from "@linooks/contracts";

/** Fourteen fixed, fictional days. Totals agree with the existing dashboard fixture. */
const samples = [
  [9, 4, 31, 72, 2],
  [15, 7, 48, 125, 4],
  [12, 5, 36, 90, 3],
  [19, 8, 59, 144, 5],
  [22, 10, 73, 180, 6],
  [28, 13, 96, 234, 8],
  [24, 9, 66, 162, 5],
  [16, 6, 44, 108, 4],
  [26, 12, 88, 216, 7],
  [31, 15, 110, 270, 9],
  [27, 11, 80, 198, 7],
  [20, 8, 58, 144, 5],
  [23, 9, 66, 162, 5],
  [25, 11, 85, 205, 6],
] as const;

export const mockDashboardDaily = DailyActivity.array().parse(
  samples.map(([kidsActive, booksRead, listenMinutes, pagesRead, quizzesTaken], index) => ({
    date: new Date(Date.UTC(2026, 10, 24 + index)).toISOString().slice(0, 10),
    kidsActive,
    booksRead,
    listenMinutes,
    pagesRead,
    quizzesTaken,
  })),
);
