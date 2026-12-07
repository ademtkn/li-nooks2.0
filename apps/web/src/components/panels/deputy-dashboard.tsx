"use client";

import { useI18n } from "@/i18n/client";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@linooks/ui/components";
import { useQuery } from "@tanstack/react-query";
import { QueryState } from "./query-state";
import { Stat } from "./stat";

export function DeputyDashboard() {
  const { t } = useI18n();
  const school = useQuery({ queryKey: ["school-stats"], queryFn: api.schoolStats });

  return (
    <QueryState query={school}>
      {(stats) => (
        <div className="space-y-8">
          <div>
            <p className="text-sm font-extrabold text-ln-navy/80">{t("w254")}</p>
            <h1 className="text-3xl font-black">{t("w256")}</h1>
            <p className="font-bold text-ln-navy/80">{t("w257")}</p>
          </div>
          <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Stat label={t("w192")} value={stats.totalKids} />
            <Stat label={t("w285")} value={stats.totalTeachers} />
            <Stat label={t("dashboard.booksRead")} value={stats.booksRead} />
            <Stat label={t("w188")} value={stats.quizzesTaken} />
          </dl>
          <Card>
            <CardHeader>
              <CardTitle>{t("w258")}</CardTitle>
            </CardHeader>
            <CardContent>
              <section
                // biome-ignore lint/a11y/noNoninteractiveTabindex: kaydırılabilir alan klavyeyle erişilebilir olmalı (axe scrollable-region-focusable)
                tabIndex={0}
                aria-label={t("w258")}
                className="overflow-x-auto"
              >
                <table className="w-full min-w-[520px] text-left">
                  <caption className="sr-only">{t("w258")}</caption>
                  <thead>
                    <tr className="border-b-2 border-ln-line text-sm">
                      <th scope="col" className="py-2">
                        {t("w258")}
                      </th>
                      <th scope="col">{t("w184")}</th>
                      <th scope="col">{t("dashboard.booksRead")}</th>
                      <th scope="col">{t("w188")}</th>
                      <th scope="col">{t("deputy.avgScore")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.classes.map((room) => (
                      <tr key={room.classId} className="border-b border-ln-line last:border-b-0">
                        <th scope="row" className="py-3">
                          {room.className}
                        </th>
                        <td>{room.kidCount}</td>
                        <td>{room.booksRead}</td>
                        <td>{room.quizzesTaken}</td>
                        <td>{room.avgQuizScore ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            </CardContent>
          </Card>
        </div>
      )}
    </QueryState>
  );
}
