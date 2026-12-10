"use client";
import { useI18n } from "@/i18n/client";
import type { Locale } from "@/i18n/config";
import type { Params } from "@/i18n/format";
import { Card } from "@linooks/ui/components";
import Link from "next/link";
import { type ReactNode, isValidElement } from "react";
import { type TeacherKey, teacherText } from "./teacher-copy";
export function useTeacherText() {
  const { locale } = useI18n();
  return { locale, text: (key: TeacherKey, params?: Params) => teacherText(locale, key, params) };
}
export function teacherHref(path: string, locale: Locale) {
  if (locale === "en") return path;
  const [route, fragment] = path.split("#", 2);
  return `${route}${route.includes("?") ? "&" : "?"}lang=${locale}${fragment ? `#${fragment}` : ""}`;
}
export function TeacherHeading({
  title,
  description,
  actions,
}: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-[#123059]">{title}</h1>
        {description && (
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--lk-muted)]">
            {description}
          </p>
        )}
      </div>
      {actions}
    </div>
  );
}
export function TeacherTable({
  caption,
  columns,
  rows,
}: { caption: string; columns: string[]; rows: ReactNode[][] }) {
  const { text } = useTeacherText();
  return (
    <section
      // biome-ignore lint/a11y/noNoninteractiveTabindex: horizontal tables need keyboard scrolling
      tabIndex={0}
      aria-label={caption}
      className="overflow-x-auto rounded-2xl border border-[var(--lk-border)] bg-[var(--lk-surface)]"
    >
      <table className="w-full min-w-[620px] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-[var(--lk-border)] bg-[#eff6fc] text-xs font-semibold text-[#345477]">
          <tr>
            {columns.map((c) => (
              <th key={c} scope="col" className="px-4 py-4">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells) => (
            <tr
              key={cells
                .map((cell) => (isValidElement(cell) ? String(cell.key ?? "") : String(cell)))
                .join("|")}
              className="border-b border-[var(--lk-border)] last:border-0"
            >
              {cells.map((cell, i) =>
                i === 0 ? (
                  <th key={columns[i]} scope="row" className="px-4 py-4 font-semibold">
                    {cell}
                  </th>
                ) : (
                  <td key={columns[i]} className="px-4 py-4">
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && (
        <p className="p-8 text-center text-sm text-[var(--lk-muted)]">{text("empty")}</p>
      )}
    </section>
  );
}
export function TeacherMetric({ label, value }: { label: string; value: ReactNode }) {
  return (
    <Card className="p-5">
      <p className="text-xs font-medium text-[var(--lk-muted)]">{label}</p>
      <p className="mt-2 text-3xl font-bold text-[#123059]">{value}</p>
    </Card>
  );
}
export function TeacherTabs({ classId, active }: { classId: number; active: string }) {
  const { locale, text } = useTeacherText();
  const items = [
    ["students", "students"],
    ["assignments", "assignments"],
    ["reading", "reading"],
    ["quizzes", "quizzes"],
    ["classes", "settings"],
  ] as const;
  return (
    <nav
      aria-label={text("class")}
      className="flex gap-1 overflow-x-auto border-b border-[var(--lk-border)]"
    >
      {items.map(([route, key]) => (
        <Link
          key={route}
          aria-current={active === route ? "page" : undefined}
          href={teacherHref(
            route === "classes"
              ? `/dashboard/classes/${classId}?tab=settings`
              : `/dashboard/${route}?class=${classId}`,
            locale,
          )}
          className={`inline-flex min-h-12 shrink-0 items-center border-b-2 px-4 text-sm font-semibold ${active === route ? "border-[#2479bc] text-[#14578b]" : "border-transparent text-[var(--lk-muted)] hover:text-[#14578b]"}`}
        >
          {text(key)}
        </Link>
      ))}
    </nav>
  );
}
