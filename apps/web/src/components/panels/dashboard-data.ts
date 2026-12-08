import type { DailyActivity } from "@linooks/contracts";

/** Uses the dataset's last day so a fixed demo remains useful after the current week. */
export function recentDailyActivity(daily: DailyActivity[], days: number): DailyActivity[] {
  const sorted = [...daily].sort((left, right) => left.date.localeCompare(right.date));
  const latest = sorted.at(-1);
  if (!latest) return [];
  const cutoff = new Date(`${latest.date}T00:00:00Z`).getTime() - (days - 1) * 86_400_000;
  return sorted.filter((day) => new Date(`${day.date}T00:00:00Z`).getTime() >= cutoff);
}
