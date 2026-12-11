import {
  type Assignment,
  type AssignmentStatus,
  IsoDate,
  type Locale,
  type ReadingLog,
} from "@linooks/contracts";
import { profileText } from "./copy";

export const dateLocale = (locale: Locale) => ({ en: "en-GB", ru: "ru-RU", ky: "ky-KG" })[locale];
/** Never coerce null/empty/number values to an epoch date. */
export function validInstant(value: unknown): Date | null {
  const parsed = IsoDate.safeParse(value);
  if (!parsed.success) return null;
  const date = new Date(parsed.data);
  return Number.isFinite(date.getTime()) && date.getTime() > 0 ? date : null;
}
export function localDayKey(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
export function parseDayKey(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  if (year < 2000 || year > 9999) return null;
  const result = new Date(year, month - 1, day, 12);
  return result.getFullYear() === year &&
    result.getMonth() === month - 1 &&
    result.getDate() === day
    ? result
    : null;
}
/** Calendar arithmetic at local noon keeps daylight-saving transitions on their actual day. */
export function shiftDay(key: string, amount: number): string {
  const date = parseDayKey(key);
  if (!date || !Number.isSafeInteger(amount)) throw new Error("Invalid calendar day");
  date.setDate(date.getDate() + amount);
  return localDayKey(date);
}
export function formatInstant(value: unknown, locale: Locale): string {
  const date = validInstant(value);
  return date
    ? new Intl.DateTimeFormat(dateLocale(locale), {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(date)
    : profileText(locale, "dateUnknown");
}
export function formatDay(key: string, locale: Locale): string {
  const day = parseDayKey(key);
  return day
    ? new Intl.DateTimeFormat(dateLocale(locale), {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(day)
    : profileText(locale, "dateUnknown");
}
export function formatDuration(seconds: number, locale: Locale): string {
  const safe = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const number = (value: number) => new Intl.NumberFormat(dateLocale(locale)).format(value);
  return safe < 60
    ? profileText(locale, "secondsShort", { count: number(safe) })
    : profileText(locale, "minutesShort", { count: number(Math.floor(safe / 60)) });
}
export function readingHours(logs: ReadingLog[]): number {
  const seconds = logs
    .filter((log) => log.mode === "read")
    .reduce((total, log) => total + Math.max(0, log.secondsSpent), 0);
  return seconds / 3600;
}
export function logsOnDay(logs: ReadingLog[], key: string): ReadingLog[] {
  if (!parseDayKey(key)) return [];
  return logs
    .filter((log) => {
      const date = validInstant(log.startedAt);
      return date !== null && localDayKey(date) === key;
    })
    .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());
}
export function recentBooks(logs: ReadingLog[]): ReadingLog[] {
  const result = new Map<number, ReadingLog>();
  for (const log of [...logs].sort(
    (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime(),
  ))
    if (!result.has(log.bookId)) result.set(log.bookId, log);
  return [...result.values()];
}
export function assignmentState(
  assignment: Pick<Assignment, "status" | "dueDate">,
  now = Date.now(),
): AssignmentStatus {
  if (assignment.status === "completed") return "completed";
  const due = validInstant(assignment.dueDate);
  if (due && due.getTime() <= now) return "overdue";
  return assignment.status;
}
export function assignmentCounts(assignments: Assignment[], now = Date.now()) {
  const counts = { assigned: 0, in_progress: 0, completed: 0, overdue: 0 };
  for (const assignment of assignments) counts[assignmentState(assignment, now)]++;
  return counts;
}
export function progressPercent(completed: number, total: number): number | null {
  if (!Number.isFinite(completed) || !Number.isFinite(total) || total <= 0 || completed < 0)
    return null;
  return Math.round(Math.min(1, completed / total) * 100);
}
export function profileErrorKey(
  error: unknown,
): "offline" | "sessionExpired" | "unavailable" | "loadError" {
  if (!error || typeof error !== "object") return "loadError";
  const data = error as { code?: unknown; kind?: unknown; error?: { code?: unknown } };
  if (data.kind === "offline") return "offline";
  const code = data.code ?? data.error?.code;
  if (code === "UNAUTHENTICATED") return "sessionExpired";
  if (code === "NOT_FOUND" || code === "NOT_IMPLEMENTED") return "unavailable";
  return "loadError";
}
