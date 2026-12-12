"use client";

import { useI18n } from "@/i18n/client";
import { USE_API } from "@/lib/kid-api-config";
import { type StudentCopyKey, studentText } from "@/lib/student-copy";
import { type LadderBadge, badgeLadder, formatDay, hoursRead } from "@/lib/student-logic";
import type { ReadingLog } from "@linooks/contracts";
import { Button, Card, Mascot, Modal } from "@linooks/ui/components";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ApiSessionControls, ApiSessionGate } from "./api-session";
import { KidShell } from "./kid-shell";
import { useStudentLogs, useStudentProfile, useStudentStats } from "./student-hooks";
import { StudentQuery } from "./student-query";

type Text = (key: StudentCopyKey, params?: Record<string, string | number>) => string;
const useText = (): Text => {
  const { locale } = useI18n();
  return (key, params) => studentText(locale, key, params);
};

const badgeTitle = (badge: LadderBadge, text: Text) =>
  badge.kind === "pages" ? text("badgePages", { count: badge.target }) : text("badgeQuiz");
const badgeRequirement = (badge: LadderBadge, text: Text) =>
  text(badge.kind === "pages" ? "badgeReqPages" : "badgeReqQuiz", { count: badge.target });

/** One badge detail dialog for every badge (UI-15). */
function BadgeDialog({ badge, onClose }: { badge: LadderBadge; onClose: () => void }) {
  const text = useText();
  return (
    <div data-theme="light">
      <Modal
        open
        onOpenChange={(open) => !open && onClose()}
        title={text("badgeDetails")}
        description={badgeTitle(badge, text)}
        closeLabel={text("close")}
        footer={
          <Button variant="navy" onClick={onClose}>
            {text("gotIt")}
          </Button>
        }
      >
        <dl className="grid gap-4">
          <div>
            <dt className="text-xs font-extrabold uppercase tracking-wide text-[var(--lk-muted)]">
              {text("requirement")}
            </dt>
            <dd className="mt-1 text-lg font-bold">{badgeRequirement(badge, text)}</dd>
          </div>
          <div>
            <dt className="sr-only">{text("badgeEarned")}</dt>
            <dd className="font-black">
              {badge.earned
                ? text("badgeEarned")
                : `${text("badgeLocked")} · ${text("badgeProgress", {
                    value: Math.min(badge.value, badge.target),
                    target: badge.target,
                  })}`}
            </dd>
          </div>
        </dl>
      </Modal>
    </div>
  );
}

function Badges({ pagesRead, quizzesTaken }: { pagesRead: number; quizzesTaken: number }) {
  const text = useText();
  const [selected, setSelected] = useState<LadderBadge | null>(null);
  return (
    <>
      <ul className="flex flex-wrap gap-2">
        {badgeLadder({ pagesRead, quizzesTaken }).map((badge) => (
          <li key={badge.id}>
            <button
              type="button"
              className="kid-badge"
              data-earned={badge.earned}
              aria-haspopup="dialog"
              onClick={() => setSelected(badge)}
            >
              <span className="kid-badge-disc" aria-hidden="true">
                {badge.kind === "pages" ? badge.target : "★"}
              </span>
              <span>{badgeTitle(badge, text)}</span>
              <span className="font-extrabold">
                {badge.earned ? text("badgeEarned") : text("badgeLocked")}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {selected && <BadgeDialog badge={selected} onClose={() => setSelected(null)} />}
    </>
  );
}

function LogTable({ logs }: { logs: ReadingLog[] }) {
  const { locale } = useI18n();
  const text = useText();
  const rows = [...logs]
    .sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt))
    .slice(0, 5);
  if (!rows.length)
    return (
      <Card data-theme="light" className="kid-card p-6 text-center">
        {text("logEmpty")}
      </Card>
    );
  return (
    <Card data-theme="light" className="kid-card overflow-x-auto p-3">
      <table className="kid-table">
        <caption className="sr-only">{text("readingLog")}</caption>
        <thead>
          <tr>
            <th scope="col">{text("colTitle")}</th>
            <th scope="col">{text("colDate")}</th>
            <th scope="col">{text("colTime")}</th>
            <th scope="col">{text("colPages")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((log) => (
            <tr key={log.id}>
              <td className="font-bold">{log.title}</td>
              <td>{formatDay(log.startedAt, locale)}</td>
              <td>
                {text("minutes", { minutes: Math.max(1, Math.round(log.secondsSpent / 60)) })}
              </td>
              <td>{log.pagesRead}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

function ProfileContent() {
  const text = useText();
  const profile = useStudentProfile();
  const stats = useStudentStats();
  const logs = useStudentLogs();
  return (
    <KidShell path="/kid/profile" libraryLink={false}>
      <ApiSessionControls />
      <div className="mb-6 flex items-center gap-4">
        <span className="kid-nav-avatar !m-0 shrink-0" style={{ width: "5rem", height: "5rem" }}>
          {profile.avatarUrl ? (
            <img src={profile.avatarUrl} alt="" width={80} height={80} />
          ) : (
            <Mascot
              as={Image}
              pose="wave"
              width={160}
              sizes="80px"
              style={{ objectPosition: "50% 8%" }}
            />
          )}
        </span>
        <h1 className="text-3xl font-black sm:text-5xl">
          {text("profileTitle", { name: profile.name })}
        </h1>
      </div>
      <StudentQuery query={stats}>
        {(data) => (
          <>
            <dl className="grid grid-cols-3 gap-3">
              {[
                ["statBooks", data.booksRead],
                ["statHours", hoursRead(data.daily)],
                ["statPages", data.pagesRead],
              ].map(([key, value]) => (
                <Card key={key} data-theme="light" className="kid-card p-4 text-center">
                  <dd className="text-3xl font-black">{value}</dd>
                  <dt className="mt-1 text-xs font-extrabold uppercase tracking-wide text-[var(--lk-muted)]">
                    {text(key as StudentCopyKey)}
                  </dt>
                </Card>
              ))}
            </dl>
            <section aria-labelledby="badges-title" className="mt-10">
              <h2 id="badges-title" className="mb-4 text-2xl font-extrabold">
                {text("badgesTitle")}
              </h2>
              {USE_API ? (
                <output
                  data-theme="light"
                  className="kid-card block rounded-2xl p-5 text-[var(--lk-muted)]"
                >
                  {text("badgesNotConnected", { count: data.badgesEarned })}
                </output>
              ) : (
                <Badges pagesRead={data.pagesRead} quizzesTaken={data.quizzesTaken} />
              )}
            </section>
          </>
        )}
      </StudentQuery>
      <section aria-labelledby="log-title" className="mt-10">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 id="log-title" className="text-2xl font-extrabold">
            {text("readingLog")}
          </h2>
          <Button asChild variant="sky" size="sm">
            <Link href="/kid/profile/log">{text("viewLog")}</Link>
          </Button>
        </div>
        <StudentQuery query={logs}>{(data) => <LogTable logs={data} />}</StudentQuery>
      </section>
    </KidShell>
  );
}

export function StudentProfile() {
  return (
    <ApiSessionGate path="/kid/profile">
      <ProfileContent />
    </ApiSessionGate>
  );
}
