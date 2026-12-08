"use client";

import { useI18n } from "@/i18n/client";
import { dashboardApi } from "@/lib/dashboard-api";
import { Card, CardContent, CardHeader, CardTitle } from "@linooks/ui/components";
import { useQuery } from "@tanstack/react-query";
import { QueryState } from "./query-state";
import { Stat } from "./stat";
import { TeacherDailyActivity, TeacherDetailTables } from "./teacher-activity";

export function TeacherDashboard() {
  const { t } = useI18n();
  const dashboard = useQuery({ queryKey: ["teacher-dashboard"], queryFn: dashboardApi.teacher });

  return (
    <QueryState query={dashboard}>
      {({ stats, classes, assignments }) => (
        <div className="space-y-7">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {t("dashboard.overview")}
            </h1>
            <p className="text-sm text-[var(--lk-muted)]">{t("dashboard.allData")}</p>
          </div>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
            <Stat label={t("dashboard.booksRead")} value={stats.totals.booksRead} />
            <Stat label={t("dashboard.pagesRead")} value={stats.totals.pagesRead} />
            <Stat label={t("dashboard.listenMinutes")} value={stats.totals.listenMinutes} />
            <Stat label={t("dashboard.quizzesTaken")} value={stats.totals.quizzesTaken} />
            <Stat label={t("dashboard.activeKids")} value={stats.totals.activeKids} />
          </div>
          <TeacherDailyActivity daily={stats.daily} />
          <TeacherDetailTables stats={stats} classes={classes} assignments={assignments} />
          <Card>
            <CardHeader>
              <CardTitle className="font-semibold">{t("w258")}</CardTitle>
              <p className="text-sm text-[var(--lk-muted)]">
                {t("dashboard.classSummary", {
                  count: classes.length,
                  students: classes.reduce((sum, room) => sum + room.kidCount, 0),
                })}
              </p>
            </CardHeader>
            <CardContent>
              <ul className="grid gap-3 sm:grid-cols-2">
                {classes.map((room) => (
                  <li
                    key={room.id}
                    className="rounded-xl border border-[var(--lk-border)] bg-[var(--lk-surface-muted)] p-5"
                  >
                    <h3 className="text-lg font-black">{room.name}</h3>
                    <p className="text-sm">
                      {t("w193")}: <strong>{room.code}</strong> · {t("w165", { v: room.kidCount })}
                    </p>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      )}
    </QueryState>
  );
}
