"use client";

import { useI18n } from "@/i18n/client";
import { type StudentCopyKey, studentText } from "@/lib/student-copy";
import { dayKey, formatDayKey, logsOnDay, stepDay } from "@/lib/student-logic";
import { Button, Card, EmptyState } from "@linooks/ui/components";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ApiSessionControls, ApiSessionGate } from "./api-session";
import { KidShell } from "./kid-shell";
import { useStudentLogs } from "./student-hooks";
import { StudentQuery } from "./student-query";

function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="26"
      height="26"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={dir === "left" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
    </svg>
  );
}

function DayLog({ logs }: { logs: Parameters<typeof logsOnDay>[0] }) {
  const { locale } = useI18n();
  const text = (key: StudentCopyKey, params?: Record<string, string | number>) =>
    studentText(locale, key, params);
  const [today, setToday] = useState<string | null>(null);
  const [day, setDay] = useState<string | null>(null);
  // The calendar day is only known in the browser; start empty so server and client markup agree.
  useEffect(() => {
    const current = dayKey(new Date());
    setToday(current);
    setDay(current);
  }, []);
  if (!today || !day) return null;
  const earliest =
    logs
      .map((log) => dayKey(log.startedAt))
      .filter((key): key is string => key !== null)
      .sort()[0] ?? today;
  const sessions = logsOnDay(logs, day);
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <Button
          variant="sky"
          size="icon"
          aria-label={text("prevDay")}
          disabled={day <= earliest}
          onClick={() => setDay(stepDay(day, -1))}
        >
          <Chevron dir="left" />
        </Button>
        <h2 className="text-center text-lg font-extrabold sm:text-2xl" aria-live="polite">
          {formatDayKey(day, locale)}
        </h2>
        <Button
          variant="sky"
          size="icon"
          aria-label={text("nextDay")}
          disabled={day >= today}
          onClick={() => setDay(stepDay(day, 1))}
        >
          <Chevron dir="right" />
        </Button>
      </div>
      {sessions.length ? (
        <ul className="mt-6 grid gap-3">
          {sessions.map((log) => (
            <li key={log.id}>
              <Card data-theme="light" className="kid-card flex items-center gap-4 p-4">
                <img
                  src={log.coverUrl}
                  alt=""
                  width={48}
                  height={64}
                  className="h-16 w-12 shrink-0 rounded-lg object-cover"
                />
                <div>
                  <p className="font-black">{log.title}</p>
                  <p className="text-sm text-[var(--lk-muted)]">
                    {text("minutes", { minutes: Math.max(1, Math.round(log.secondsSpent / 60)) })}
                    {" · "}
                    {log.pagesRead} {text("colPages").toLowerCase()}
                  </p>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      ) : (
        <Card data-theme="light" className="kid-card mt-6">
          <EmptyState title={text("dayEmpty")} mascotPose="books" />
        </Card>
      )}
    </>
  );
}

function DailyLogContent() {
  const { locale } = useI18n();
  const logs = useStudentLogs();
  return (
    <KidShell path="/kid/profile/log" libraryLink={false}>
      <ApiSessionControls />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-black sm:text-5xl">{studentText(locale, "readingLog")}</h1>
        <Button asChild variant="outline" size="sm">
          <Link href="/kid/profile">{studentText(locale, "backProfile")}</Link>
        </Button>
      </div>
      <StudentQuery query={logs}>{(data) => <DayLog logs={data} />}</StudentQuery>
    </KidShell>
  );
}

export function StudentDailyLog() {
  return (
    <ApiSessionGate path="/kid/profile/log">
      <DailyLogContent />
    </ApiSessionGate>
  );
}
