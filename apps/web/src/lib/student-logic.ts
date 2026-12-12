import type { Assignment, Locale, ReadingLog } from "@linooks/contracts";

/** Day boundaries follow the product's home time zone (Kyrgyzstan has no DST). */
export const APP_TIME_ZONE = "Asia/Bishkek";
/** Anything earlier is treated as missing data (an epoch value would print "1970"). */
const EARLIEST_VALID = Date.UTC(2000, 0, 1);

/** Null, empty, unparsable and epoch-like values never become a Date. */
export function validDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const time = Date.parse(value);
  return Number.isFinite(time) && time >= EARLIEST_VALID ? new Date(time) : null;
}

// Some browsers ship no Kyrgyz date data and silently format "ky" in the device language (Turkish
// on a Turkish phone). For those we format Kyrgyz dates ourselves, matching the CLDR output.
const KY_MONTHS = [
  "январь",
  "февраль",
  "март",
  "апрель",
  "май",
  "июнь",
  "июль",
  "август",
  "сентябрь",
  "октябрь",
  "ноябрь",
  "декабрь",
] as const;
const KY_MONTHS_SHORT = [
  "янв.",
  "фев.",
  "мар.",
  "апр.",
  "май",
  "июн.",
  "июл.",
  "авг.",
  "сен.",
  "окт.",
  "ноя.",
  "дек.",
] as const;
const KY_WEEKDAYS = [
  "жекшемби",
  "дүйшөмбү",
  "шейшемби",
  "шаршемби",
  "бейшемби",
  "жума",
  "ишемби",
] as const; // Sunday first, like Date#getUTCDay

let kyChecked: boolean | undefined;
/** True when this runtime really formats Kyrgyz instead of falling back to another language. */
export function runtimeKnowsKyrgyz(): boolean {
  kyChecked ??= Intl.DateTimeFormat.supportedLocalesOf(["ky"]).length > 0;
  return kyChecked;
}

const splitKey = (key: string) => {
  const [year = 0, month = 1, day = 1] = key.split("-").map(Number);
  return { year, month, day };
};

/** `2026-ж. 5-дек.` for a `YYYY-MM-DD` key. */
export function kyShortDate(key: string): string {
  const { year, month, day } = splitKey(key);
  return `${year}-ж. ${day}-${KY_MONTHS_SHORT[month - 1] ?? ""}`;
}

/** `2026-ж., 5-декабрь, ишемби` for a `YYYY-MM-DD` key. */
export function kyLongDate(key: string): string {
  const { year, month, day } = splitKey(key);
  const weekday = KY_WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()] ?? "";
  return `${year}-ж., ${day}-${KY_MONTHS[month - 1] ?? ""}, ${weekday}`;
}

/** Calendar date for people; a dash when the value is missing or invalid, never "Invalid Date". */
export function formatDay(value: string | null | undefined, locale: Locale): string {
  const date = validDate(value);
  if (!date) return "—";
  if (locale === "ky" && !runtimeKnowsKyrgyz()) {
    const key = dayKey(date);
    return key ? kyShortDate(key) : "—";
  }
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: APP_TIME_ZONE,
  }).format(date);
}

/** `YYYY-MM-DD` in the home time zone, or null for invalid input. */
export function dayKey(value: Date | string | null | undefined): string | null {
  const date = value instanceof Date ? value : validDate(value);
  if (!date || Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;
export const isDayKey = (value: string | null | undefined): value is string =>
  !!value && DAY_KEY.test(value) && validDate(`${value}T12:00:00Z`) !== null;

/** Moves a day key by whole days without depending on the device time zone. */
export function stepDay(key: string, delta: number): string {
  const [year = 0, month = 1, day = 1] = key.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + delta)).toISOString().slice(0, 10);
}

export function formatDayKey(key: string, locale: Locale): string {
  if (locale === "ky" && !runtimeKnowsKyrgyz()) return kyLongDate(key);
  return new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${key}T12:00:00Z`));
}

/** Reading sessions that started on the given day, newest first. */
export function logsOnDay(logs: readonly ReadingLog[], key: string): ReadingLog[] {
  return logs
    .filter((log) => dayKey(log.startedAt) === key)
    .sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt));
}

/** Newest session per book. Sessions with unusable dates sort last instead of disappearing. */
export function recentBooks(logs: readonly ReadingLog[]): ReadingLog[] {
  const time = (log: ReadingLog) => validDate(log.startedAt)?.getTime() ?? Number.NEGATIVE_INFINITY;
  const seen = new Set<number>();
  return [...logs]
    .sort((a, b) => time(b) - time(a))
    .filter((log) => {
      if (seen.has(log.bookId)) return false;
      seen.add(log.bookId);
      return true;
    });
}

// ---------------------------------------------------------------- assignments

export type AssignmentView = "completed" | "in_progress" | "pending" | "overdue";
export type AssignmentFilter = "all" | AssignmentView;
export const assignmentFilters: readonly AssignmentFilter[] = [
  "all",
  "pending",
  "in_progress",
  "completed",
  "overdue",
];

/**
 * One rule for every counter and filter. A finished assignment stays completed; otherwise a due
 * day that is before today (home time zone) is overdue; the rest follows the server status.
 */
export function assignmentView(
  assignment: Pick<Assignment, "status" | "dueDate">,
  now: Date,
): AssignmentView {
  if (assignment.status === "completed") return "completed";
  const due = dayKey(assignment.dueDate);
  const today = dayKey(now);
  if (assignment.status === "overdue" || (due && today && due < today)) return "overdue";
  return assignment.status === "in_progress" ? "in_progress" : "pending";
}

export type AssignmentCounts = Record<AssignmentFilter, number>;
export function countAssignments(
  assignments: readonly Pick<Assignment, "status" | "dueDate">[],
  now: Date,
): AssignmentCounts {
  const counts: AssignmentCounts = {
    all: assignments.length,
    completed: 0,
    in_progress: 0,
    pending: 0,
    overdue: 0,
  };
  for (const assignment of assignments) counts[assignmentView(assignment, now)] += 1;
  return counts;
}

export function filterAssignments<T extends Pick<Assignment, "status" | "dueDate">>(
  assignments: readonly T[],
  filter: AssignmentFilter,
  now: Date,
): T[] {
  const due = (item: T) => validDate(item.dueDate)?.getTime() ?? Number.POSITIVE_INFINITY;
  return assignments
    .filter((item) => filter === "all" || assignmentView(item, now) === filter)
    .sort((a, b) => due(a) - due(b));
}

/** Percentage shown on a card; guards empty totals and out-of-range values. */
export function assignmentPercent(progress: { completed: number; total: number }): number {
  if (!(progress.total > 0)) return 0;
  return Math.min(100, Math.max(0, Math.round((progress.completed / progress.total) * 100)));
}

// --------------------------------------------------------------------- badges

export const PAGE_BADGE_TARGETS = [5, 10, 20, 50, 100] as const;
/** Demo threshold: the product rule for "Quiz Master" is not defined yet (docs/09). */
export const QUIZ_MASTER_TARGET = 5;

export type LadderBadge = {
  id: string;
  kind: "pages" | "quiz";
  target: number;
  value: number;
  earned: boolean;
};

/** Reference ladder (UI-14): 5/10/20/50/100 pages plus Quiz Master, from the child's own totals. */
export function badgeLadder(totals: { pagesRead: number; quizzesTaken: number }): LadderBadge[] {
  const make = (kind: "pages" | "quiz", target: number, value: number): LadderBadge => ({
    id: `${kind}-${target}`,
    kind,
    target,
    value,
    earned: value >= target,
  });
  return [
    ...PAGE_BADGE_TARGETS.map((target) => make("pages", target, totals.pagesRead)),
    make("quiz", QUIZ_MASTER_TARGET, totals.quizzesTaken),
  ];
}

export function hoursRead(daily: readonly { minutesRead: number }[]): number {
  const minutes = daily.reduce((sum, day) => sum + Math.max(0, day.minutesRead), 0);
  return Math.round((minutes / 60) * 10) / 10;
}

// ------------------------------------------------------------------ favorites

export type FavoriteMap = Record<string, number[]>;

/** Reads stored favorites defensively; malformed storage becomes an empty map. */
export function parseFavorites(raw: string | null | undefined): FavoriteMap {
  if (!raw) return {};
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    const out: FavoriteMap = {};
    for (const [key, ids] of Object.entries(value)) {
      if (Array.isArray(ids))
        out[key] = ids.filter((id): id is number => Number.isSafeInteger(id) && id > 0);
    }
    return out;
  } catch {
    return {};
  }
}

export const favoritesOf = (map: FavoriteMap, profile: string): number[] => map[profile] ?? [];

/** Returns a new map; one child's choice never touches another child's list. */
export function toggleFavorite(map: FavoriteMap, profile: string, bookId: number): FavoriteMap {
  const current = favoritesOf(map, profile);
  const next = current.includes(bookId)
    ? current.filter((id) => id !== bookId)
    : [bookId, ...current];
  return { ...map, [profile]: next };
}
