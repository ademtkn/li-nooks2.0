"use client";

import { useI18n } from "@/i18n/client";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@linooks/ui/components";
import { useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";
import { QueryState } from "./query-state";
import { Stat } from "./stat";
import {
  DashboardTableHead,
  TableRegion,
  dashboardRowClass,
  dashboardTableClass,
} from "./table-region";

export function DeputyDashboard() {
  const { t, locale } = useI18n();
  const [search, setSearch] = useState("");
  const searchId = useId();
  const school = useQuery({ queryKey: ["school-stats"], queryFn: api.schoolStats });

  return (
    <QueryState query={school}>
      {(stats) => {
        const term = search.trim().normalize("NFKC").toLocaleLowerCase(locale);
        const classes = stats.classes
          .filter((room) =>
            room.className.normalize("NFKC").toLocaleLowerCase(locale).includes(term),
          )
          .sort((left, right) =>
            left.className.localeCompare(right.className, locale, { numeric: true }),
          );

        return (
          <div className="space-y-8">
            <div className="space-y-2">
              <p className="text-sm font-extrabold text-ln-navy/80">{t("w254")}</p>
              <h1 className="text-3xl font-black">{t("w256")}</h1>
              <p className="font-bold text-ln-navy/80">{t("w257")}</p>
              <p className="text-sm text-ln-navy/80">{t("dashboard.allData")}</p>
            </div>
            <dl className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
              <Stat label={t("w192")} value={stats.totalKids} />
              <Stat label={t("w285")} value={stats.totalTeachers} />
              <Stat label={t("dashboard.booksRead")} value={stats.booksRead} />
              <Stat label={t("dashboard.pagesRead")} value={stats.pagesRead} />
              <Stat label={t("dashboard.listenMinutes")} value={stats.listenMinutes} />
              <Stat label={t("dashboard.quizzesTaken")} value={stats.quizzesTaken} />
            </dl>
            <Card>
              <CardHeader className="gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <CardTitle>{t("w258")}</CardTitle>
                  <p id={`${searchId}-note`} className="max-w-xl text-sm text-ln-navy/80">
                    {t("dashboard.classSearchNote")}
                  </p>
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor={searchId} className="text-sm font-bold">
                    {t("dashboard.classSearch")}
                  </label>
                  <input
                    id={searchId}
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder={t("dashboard.classSearchPlaceholder")}
                    aria-describedby={`${searchId}-note`}
                    className="min-h-12 w-full rounded-card border border-ln-card-edge bg-white px-3 text-sm sm:w-60"
                  />
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p aria-live="polite" className="text-sm font-bold">
                  {t("dashboard.classResults", { count: classes.length })}
                </p>
                {classes.length === 0 ? (
                  <p className="rounded-card bg-ln-tint p-4">{t("dashboard.noMatchingClasses")}</p>
                ) : (
                  <TableRegion label={t("w258")}>
                    <table className={dashboardTableClass}>
                      <caption className="sr-only">{t("w258")}</caption>
                      <DashboardTableHead
                        columns={[
                          t("dashboard.class"),
                          t("w184"),
                          t("dashboard.booksRead"),
                          t("dashboard.pagesRead"),
                          t("dashboard.listenMinutes"),
                          t("dashboard.quizzesTaken"),
                          t("deputy.avgScore"),
                        ]}
                      />
                      <tbody>
                        {classes.map((room) => (
                          <tr key={room.classId} className={dashboardRowClass}>
                            <th scope="row">{room.className}</th>
                            <td className="tabular-nums">{room.kidCount}</td>
                            <td className="tabular-nums">{room.booksRead}</td>
                            <td className="tabular-nums">{room.pagesRead}</td>
                            <td className="tabular-nums">{room.listenMinutes}</td>
                            <td className="tabular-nums">{room.quizzesTaken}</td>
                            <td className="tabular-nums">
                              {room.avgQuizScore === null
                                ? "—"
                                : t("dashboard.scorePercent", { score: room.avgQuizScore })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </TableRegion>
                )}
              </CardContent>
            </Card>
          </div>
        );
      }}
    </QueryState>
  );
}
