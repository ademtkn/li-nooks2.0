"use client";

import { useI18n } from "@/i18n/client";
import { type StudentCopyKey, studentText } from "@/lib/student-copy";
import {
  type AssignmentFilter,
  assignmentFilters,
  assignmentPercent,
  assignmentView,
  countAssignments,
  filterAssignments,
  formatDay,
} from "@/lib/student-logic";
import type { Assignment } from "@linooks/contracts";
import { Card, Progress } from "@linooks/ui/components";
import Link from "next/link";
import { useState } from "react";
import { ApiSessionControls, ApiSessionGate } from "./api-session";
import { KidShell } from "./kid-shell";
import { useNow, useStudentAssignments } from "./student-hooks";
import { StudentQuery } from "./student-query";

const viewLabel = {
  completed: "countCompleted",
  in_progress: "countInProgress",
  pending: "countPending",
  overdue: "countOverdue",
} as const satisfies Record<string, StudentCopyKey>;
const filterLabel: Record<AssignmentFilter, StudentCopyKey> = { all: "filterAll", ...viewLabel };
const counterOrder = ["all", "completed", "in_progress", "pending", "overdue"] as const;
const counterLabel: Record<(typeof counterOrder)[number], StudentCopyKey> = {
  all: "countTotal",
  ...viewLabel,
};

function AssignmentList({ items }: { items: Assignment[] }) {
  const { locale } = useI18n();
  const now = useNow();
  const [filter, setFilter] = useState<AssignmentFilter>("all");
  const text = (key: StudentCopyKey, params?: Record<string, string | number>) =>
    studentText(locale, key, params);
  const counts = countAssignments(items, now);
  const shown = filterAssignments(items, filter, now);
  return (
    <>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {counterOrder.map((key) => (
          <Card key={key} data-theme="light" className="kid-card p-4 text-center">
            <dt className="text-xs font-extrabold uppercase tracking-wide text-[var(--lk-muted)]">
              {text(counterLabel[key])}
            </dt>
            <dd className="mt-1 text-3xl font-black">{counts[key]}</dd>
          </Card>
        ))}
      </dl>
      <fieldset className="mt-6 flex flex-wrap gap-2 border-0 p-0">
        <legend className="sr-only">{text("filterLabel")}</legend>
        {assignmentFilters.map((key) => (
          <button
            key={key}
            type="button"
            className="kid-chip"
            aria-pressed={filter === key}
            onClick={() => setFilter(key)}
          >
            {text(filterLabel[key])} ({counts[key]})
          </button>
        ))}
      </fieldset>
      {shown.length ? (
        <ul className="mt-6 grid gap-4">
          {shown.map((assignment) => {
            const view = assignmentView(assignment, now);
            return (
              <li key={assignment.id}>
                <Card data-theme="light" className="kid-card flex flex-wrap items-center gap-4 p-4">
                  <img
                    src={assignment.book.coverUrl}
                    alt=""
                    width={72}
                    height={96}
                    className="h-24 w-[4.5rem] shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1 basis-56">
                    <h2
                      lang={assignment.book.languageCode}
                      className="text-lg font-black leading-snug"
                    >
                      <Link href={`/kid/book/${assignment.book.id}`} className="hover:underline">
                        {assignment.title}
                      </Link>
                    </h2>
                    <p className="mt-1 text-sm text-[var(--lk-muted)]">
                      {text("fromTeacher", { name: assignment.assignedByName })}
                      {" · "}
                      {assignment.dueDate
                        ? text("due", { date: formatDay(assignment.dueDate, locale) })
                        : text("noDue")}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="kid-status" data-status={view}>
                        {text(viewLabel[view])}
                      </span>
                      {assignment.quizRequired && (
                        <span className="text-xs font-bold text-[var(--lk-muted)]">
                          {text("quizRequired")}
                        </span>
                      )}
                    </div>
                    <Progress
                      className="mt-3"
                      label={text("pagesOf", {
                        done: assignment.progress.completed,
                        total: assignment.progress.total,
                      })}
                      value={assignmentPercent(assignment.progress)}
                    />
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      ) : (
        <Card data-theme="light" className="kid-card mt-6 p-8 text-center">
          {text("assignmentsEmpty")}
        </Card>
      )}
    </>
  );
}

function AssignmentsContent() {
  const { locale } = useI18n();
  const query = useStudentAssignments();
  return (
    <KidShell path="/kid/assignments" libraryLink={false}>
      <ApiSessionControls />
      <h1 className="mb-6 text-3xl font-black sm:text-5xl">
        {studentText(locale, "assignmentsTitle")}
      </h1>
      <StudentQuery query={query}>
        {(items) =>
          items ? (
            <AssignmentList items={items} />
          ) : (
            <output data-theme="light" className="kid-card block p-8 text-center">
              {studentText(locale, "assignmentsNotConnected")}
            </output>
          )
        }
      </StudentQuery>
    </KidShell>
  );
}

export function StudentAssignments() {
  return (
    <ApiSessionGate path="/kid/assignments">
      <AssignmentsContent />
    </ApiSessionGate>
  );
}
