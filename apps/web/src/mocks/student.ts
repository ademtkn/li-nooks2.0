import type { Assignment, KidReadingStats, ListResponse, ReadingLog } from "@linooks/contracts";
import { dayKey, stepDay } from "../lib/student-logic";
import { mockBooks } from "./data";
import { demoSummary } from "./reader";

/**
 * Synthetic reading history for the demo child. Every date is computed from `now`, so nothing goes
 * stale and nothing is ever missing; the pages always add up to the same totals.
 */
const SESSION_DAY_OFFSETS = [0, 1, 2, 4, 5, 7, 8, 9, 11, 12, 14, 15, 16, 18, 19, 21, 22] as const;
const PAGES_PER_SESSION = 4; // the demo story has four pages

/** Kyrgyzstan is UTC+6 all year, so a fixed offset is an exact local time (no DST). */
const BISHKEK_OFFSET = "+06:00";
const HOUR_MS = 3_600_000;

/** `hour`:00 on the calendar day `offset` days before today in the product's time zone. */
const day = (now: Date, offset: number, hour = 10) => {
  const key = stepDay(dayKey(now) ?? now.toISOString().slice(0, 10), -offset);
  return new Date(`${key}T${String(hour).padStart(2, "0")}:00:00${BISHKEK_OFFSET}`).toISOString();
};

const page = <T>(data: T[]): ListResponse<T> => ({
  data,
  meta: { page: 1, perPage: 100, total: data.length, totalPages: 1 },
});

export function mockKidLogs(now: Date): ListResponse<ReadingLog> {
  const logs = SESSION_DAY_OFFSETS.map((offset, index): ReadingLog => {
    const book = mockBooks[index % mockBooks.length];
    if (!book) throw new Error("mock catalog is empty");
    // Today's session ran in the last two hours but never before local midnight and never in the
    // future, so it always lands on today's calendar day; older ones sit at fixed hours.
    const todayStart = Date.parse(day(now, 0, 0));
    const started = Math.max(todayStart, now.getTime() - 2 * HOUR_MS);
    const startedAt = offset === 0 ? new Date(started).toISOString() : day(now, offset);
    const finishedAt =
      offset === 0
        ? new Date(Math.max(started, now.getTime() - HOUR_MS)).toISOString()
        : day(now, offset, 11);
    const completed = index % 5 !== 1;
    return {
      id: index + 1,
      bookId: book.id,
      title: book.title,
      coverUrl: book.coverUrl,
      mode: "read",
      pagesRead: completed ? PAGES_PER_SESSION : 2,
      secondsSpent: completed ? 240 + index * 20 : 90,
      startedAt,
      finishedAt: completed ? finishedAt : null,
      completed,
    };
  });
  return page(logs);
}

export function mockKidStats(now: Date): KidReadingStats {
  const logs = mockKidLogs(now).data;
  const daily = new Map<
    string,
    { minutesRead: number; pagesRead: number; booksFinished: number }
  >();
  for (const log of logs) {
    const key = dayKey(log.startedAt) ?? log.startedAt.slice(0, 10);
    const entry = daily.get(key) ?? { minutesRead: 0, pagesRead: 0, booksFinished: 0 };
    entry.minutesRead += Math.round(log.secondsSpent / 60);
    entry.pagesRead += log.pagesRead;
    entry.booksFinished += log.completed ? 1 : 0;
    daily.set(key, entry);
  }
  const pagesRead = logs.reduce((sum, log) => sum + log.pagesRead, 0);
  return {
    booksRead: logs.filter((log) => log.completed).length,
    booksListened: 0,
    quizzesTaken: 3,
    pagesRead,
    listenMinutes: 0,
    badgesEarned: [5, 10, 20, 50].filter((target) => pagesRead >= target).length,
    daily: [...daily.entries()].map(([date, value]) => ({ date, quizzesPassed: 0, ...value })),
  };
}

type Plan = {
  status: Assignment["status"];
  due: number | null;
  done: number;
  quiz: boolean;
};
// Day offsets are relative to today: negative = already past.
const PLANS: readonly Plan[] = [
  { status: "completed", due: -5, done: 4, quiz: true },
  { status: "in_progress", due: 3, done: 2, quiz: false },
  { status: "assigned", due: 7, done: 0, quiz: true },
  { status: "assigned", due: -2, done: 0, quiz: false },
  { status: "in_progress", due: -4, done: 1, quiz: true },
  { status: "assigned", due: null, done: 0, quiz: false },
];

export function mockKidAssignments(now: Date): ListResponse<Assignment> {
  const data = PLANS.map((plan, index): Assignment => {
    const book = mockBooks[(index + 3) % mockBooks.length];
    if (!book) throw new Error("mock catalog is empty");
    const due = plan.due === null ? null : day(now, -plan.due, 18);
    return {
      id: index + 1,
      title: book.title,
      book: demoSummary(book),
      classId: 1,
      kidIds: null,
      quizRequired: plan.quiz,
      dueDate: due,
      assignedByName: "Ms. Demo",
      createdAt: day(now, 10 + index),
      status: plan.status,
      progress: { completed: plan.done, total: PAGES_PER_SESSION },
    };
  });
  return page(data);
}
