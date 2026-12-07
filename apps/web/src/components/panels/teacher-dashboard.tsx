"use client";

import { useI18n } from "@/i18n/client";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format-date";
import { Card, CardContent, CardHeader, CardTitle, cn } from "@linooks/ui/components";
import { useQuery } from "@tanstack/react-query";
import { QueryState } from "./query-state";
import { Stat } from "./stat";

export function TeacherDashboard() {
  const { t, locale } = useI18n();
  const dashboard = useQuery({
    queryKey: ["teacher-dashboard"],
    queryFn: async () => {
      const [stats, classes, assignments] = await Promise.all([
        api.teacherStats(),
        api.classes(),
        api.assignments(),
      ]);
      return { stats, classes: classes.data, assignments: assignments.data };
    },
  });

  return (
    <QueryState query={dashboard}>
      {({ stats, classes, assignments }) => (
        <div className="space-y-8">
          <h1 className="text-3xl font-black">{t("dashboard.welcome", { name: "Demo" })}</h1>
          <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Stat label={t("dashboard.booksRead")} value={stats.totals.booksRead} />
            <Stat label={t("dashboard.pagesRead")} value={stats.totals.pagesRead} />
            <Stat label={t("dashboard.listenMinutes")} value={stats.totals.listenMinutes} />
            <Stat label={t("dashboard.activeKids")} value={stats.totals.activeKids} />
          </dl>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>{t("w157")}</CardTitle>
              </CardHeader>
              <CardContent>
                {stats.recentReaders.length === 0 ? (
                  <p>{t("w158")}</p>
                ) : (
                  <ul className="divide-y divide-ln-line">
                    {stats.recentReaders.map((reader) => (
                      <li key={reader.kidId} className="flex justify-between gap-3 py-3">
                        <span>
                          <strong>{reader.kidName}</strong> — {reader.bookTitle}
                        </span>
                        <time dateTime={reader.at} className="shrink-0 text-sm">
                          {formatDate(reader.at, locale)}
                        </time>
                      </li>
                    ))}
                  </ul>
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
                  <ul className="divide-y divide-ln-line">
                    {assignments.map((item) => (
                      <li key={item.id} className="py-3">
                        <p className="font-extrabold">{item.title}</p>
                        <p
                          className={cn(
                            "text-sm",
                            item.status === "overdue" && "font-bold text-red-700",
                          )}
                        >
                          {t("w165", { v: item.progress.total })} · {item.progress.completed}/
                          {item.progress.total}
                          {item.dueDate &&
                            ` · ${t("w166", { v: formatDate(item.dueDate, locale) })}`}
                          {item.status === "overdue" && ` · ${t("w167")}`}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
          <Card>
            <CardHeader>
              <CardTitle>{t("w258")}</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="grid gap-3 sm:grid-cols-2">
                {classes.map((room) => (
                  <li key={room.id} className="rounded-card border border-ln-line p-4">
                    <p className="text-lg font-black">{room.name}</p>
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
