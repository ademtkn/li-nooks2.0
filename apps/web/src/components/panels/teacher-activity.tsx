"use client";

import { useI18n } from "@/i18n/client";
import { formatDate } from "@/lib/format-date";
import type {
  Assignment,
  ClassRoom,
  DailyActivity,
  TeacherDashboardStats,
} from "@linooks/contracts";
import { Card, CardContent, CardHeader, CardTitle, cn } from "@linooks/ui/components";
import { useId, useState } from "react";
import { recentDailyActivity } from "./dashboard-data";
import {
  DashboardTableHead,
  TableRegion,
  dashboardRowClass,
  dashboardTableClass,
} from "./table-region";

export function TeacherDailyActivity({ daily: source }: { daily: DailyActivity[] }) {
  const { t, locale } = useI18n();
  const [days, setDays] = useState(7);
  const periodId = useId();
  const daily = recentDailyActivity(source, days);
  const period = daily.reduce(
    (sum, day) => ({
      books: sum.books + day.booksRead,
      pages: sum.pages + day.pagesRead,
      quizzes: sum.quizzes + day.quizzesTaken,
    }),
    { books: 0, pages: 0, quizzes: 0 },
  );

  return (
    <Card>
      <CardHeader className="gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <CardTitle>{t("dashboard.dailyActivity")}</CardTitle>
          <p id={`${periodId}-note`} className="max-w-xl text-sm text-ln-navy/80">
            {t("dashboard.periodNote")}
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-1">
          <label htmlFor={periodId} className="text-sm font-bold">
            {t("dashboard.period")}
          </label>
          <select
            id={periodId}
            value={days}
            onChange={(event) => setDays(Number(event.target.value))}
            aria-describedby={`${periodId}-note`}
            className="min-h-12 rounded-card border border-ln-card-edge bg-white px-3 font-bold"
          >
            <option value={7}>{t("dashboard.lastDays", { days: 7 })}</option>
            <option value={14}>{t("dashboard.lastDays", { days: 14 })}</option>
          </select>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p aria-live="polite" className="rounded-card bg-ln-tint p-3 text-sm font-bold">
          {t("dashboard.periodSummary", period)}
        </p>
        {daily.length === 0 ? (
          <p>{t("dashboard.noActivity")}</p>
        ) : (
          <TableRegion label={t("dashboard.dailyActivity")}>
            <table className={dashboardTableClass}>
              <caption className="sr-only">
                {t("dashboard.dailyActivity")} — {t("dashboard.lastDays", { days })}
              </caption>
              <DashboardTableHead
                columns={[
                  t("dashboard.date"),
                  t("dashboard.activeKids"),
                  t("dashboard.booksRead"),
                  t("dashboard.pagesRead"),
                  t("dashboard.listenMinutes"),
                  t("dashboard.quizzesTaken"),
                ]}
              />
              <tbody>
                {daily.map((day) => (
                  <tr key={day.date} className={dashboardRowClass}>
                    <th scope="row">
                      <time dateTime={day.date}>{formatDate(`${day.date}T00:00:00Z`, locale)}</time>
                    </th>
                    <td className="tabular-nums">{day.kidsActive}</td>
                    <td className="tabular-nums">{day.booksRead}</td>
                    <td className="tabular-nums">{day.pagesRead}</td>
                    <td className="tabular-nums">{day.listenMinutes}</td>
                    <td className="tabular-nums">{day.quizzesTaken}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableRegion>
        )}
      </CardContent>
    </Card>
  );
}

export function TeacherDetailTables({
  stats,
  classes,
  assignments,
}: {
  stats: TeacherDashboardStats;
  classes: ClassRoom[];
  assignments: Assignment[];
}) {
  const { t, locale } = useI18n();
  const readingTime = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Bishkek",
  });
  const statusLabels = {
    assigned: t("dashboard.assigned"),
    in_progress: t("dashboard.inProgress"),
    completed: t("dashboard.completed"),
    overdue: t("w167"),
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>{t("w157")}</CardTitle>
        </CardHeader>
        <CardContent>
          {stats.recentReaders.length === 0 ? (
            <p>{t("w158")}</p>
          ) : (
            <TableRegion label={t("w157")}>
              <table className={dashboardTableClass}>
                <caption className="sr-only">{t("w157")}</caption>
                <DashboardTableHead
                  columns={[
                    t("dashboard.student"),
                    t("dashboard.book"),
                    t("dashboard.lastPage"),
                    t("dashboard.readAt"),
                  ]}
                />
                <tbody>
                  {stats.recentReaders.map((reader) => (
                    <tr key={`${reader.kidId}-${reader.at}`} className={dashboardRowClass}>
                      <th scope="row">{reader.kidName}</th>
                      <td>{reader.bookTitle}</td>
                      <td className="tabular-nums">{reader.lastPage}</td>
                      <td>
                        <time dateTime={reader.at}>{readingTime.format(new Date(reader.at))}</time>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableRegion>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t("w162")}</CardTitle>
        </CardHeader>
        <CardContent>
          {assignments.length === 0 ? (
            <p>{t("w168")}</p>
          ) : (
            <TableRegion label={t("w162")}>
              <table className={dashboardTableClass}>
                <caption className="sr-only">{t("w162")}</caption>
                <DashboardTableHead
                  columns={[
                    t("dashboard.assignment"),
                    t("dashboard.class"),
                    t("dashboard.completion"),
                    t("dashboard.dueDate"),
                    t("dashboard.status"),
                  ]}
                />
                <tbody>
                  {assignments.map((item) => (
                    <tr key={item.id} className={dashboardRowClass}>
                      <th scope="row">{item.title}</th>
                      <td>{classes.find((room) => room.id === item.classId)?.name ?? "—"}</td>
                      <td className="tabular-nums">
                        <div className="flex items-center gap-2">
                          <progress
                            value={item.progress.completed}
                            max={Math.max(item.progress.total, 1)}
                            aria-label={`${item.title}: ${t("dashboard.completion")}`}
                            className="h-2 w-16 accent-ln-navy"
                          />
                          <span>
                            {item.progress.completed}/{item.progress.total}
                          </span>
                        </div>
                      </td>
                      <td>
                        {item.dueDate ? (
                          <time dateTime={item.dueDate}>{formatDate(item.dueDate, locale)}</time>
                        ) : (
                          t("dashboard.noDueDate")
                        )}
                      </td>
                      <td>
                        <span
                          className={cn(
                            "inline-block rounded-pill px-3 py-1 text-xs font-extrabold",
                            item.status === "overdue" ? "bg-ln-gold-soft" : "bg-ln-tint",
                          )}
                        >
                          {statusLabels[item.status]}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableRegion>
          )}
        </CardContent>
      </Card>
    </>
  );
}
