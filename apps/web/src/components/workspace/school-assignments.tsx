"use client";

import { useI18n } from "@/i18n/client";
import { formatDate } from "@/lib/format-date";
import { teacherAssignmentStatus } from "@/lib/teacher-tools";
import { DEMO_NOW } from "@/lib/workspace-store";
import type { Assignment } from "@linooks/contracts";
import { Badge, Button, EmptyState, Input, Modal, Progress, Select } from "@linooks/ui/components";
import Link from "next/link";
import { useState } from "react";
import { useWorkspace } from "./provider";
import {
  WorkspaceDemoNote,
  WorkspaceHeading,
  WorkspaceSection,
  WorkspaceTable,
  useWorkspaceText,
} from "./shared-ui";

function displayStatus(assignment: Assignment) {
  const status = teacherAssignmentStatus(assignment, DEMO_NOW);
  return status === "in_progress" ? "inProgress" : status;
}

export function SchoolAssignments({ compact = false }: { compact?: boolean }) {
  const { state } = useWorkspace("deputy");
  const { locale } = useI18n();
  const t = useWorkspaceText();
  const [classId, setClassId] = useState("");
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [detail, setDetail] = useState<number | null>(null);
  const selected = state.assignments.find((assignment) => assignment.id === detail);
  const suffix = locale === "en" ? "" : `?lang=${locale}`;
  const className = (assignment: Assignment) =>
    assignment.classId
      ? (state.classes.find((row) => row.id === assignment.classId)?.name ?? "—")
      : [
          ...new Set(
            (assignment.kidIds ?? []).flatMap((kidId) =>
              state.classes
                .filter((row) =>
                  state.enrollments[row.id]?.some((student) => student.kidId === kidId),
                )
                .map((row) => row.name),
            ),
          ),
        ].join(", ");
  const rows = [...state.assignments]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .filter((assignment) => {
      const inClass =
        !classId ||
        assignment.classId === Number(classId) ||
        assignment.kidIds?.some((id) =>
          state.enrollments[Number(classId)]?.some((student) => student.kidId === id),
        );
      return (
        inClass &&
        (!status || displayStatus(assignment) === status) &&
        `${assignment.title} ${assignment.book.title} ${className(assignment)}`
          .toLocaleLowerCase()
          .includes(query.trim().toLocaleLowerCase())
      );
    })
    .slice(0, compact ? 3 : undefined);
  const body = (
    <>
      {!compact && (
        <div className="mb-6 grid items-end gap-4 md:grid-cols-[2fr_1fr_1fr]">
          <Input
            label={t("search")}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            maxLength={120}
          />
          <Select
            label={t("classes")}
            value={classId}
            onChange={(event) => setClassId(event.target.value)}
            options={[
              { value: "", label: t("allClasses") },
              ...state.classes.map((row) => ({ value: String(row.id), label: row.name })),
            ]}
          />
          <Select
            label={t("status")}
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            options={[
              { value: "", label: t("all") },
              ...(["assigned", "inProgress", "completed", "overdue"] as const).map((key) => ({
                value: key,
                label: t(key),
              })),
            ]}
          />
        </div>
      )}
      {rows.length ? (
        <WorkspaceTable
          caption={t("schoolAssignments")}
          headers={[
            t("assignmentBook"),
            t("classes"),
            t("dueDate"),
            t("status"),
            t("completion"),
            t("actions"),
          ]}
        >
          {rows.map((assignment) => {
            const currentStatus = displayStatus(assignment);
            return (
              <tr key={assignment.id}>
                <th scope="row" className="px-4 py-4">
                  <button
                    type="button"
                    className="min-h-12 text-left font-semibold underline underline-offset-4"
                    onClick={() => setDetail(assignment.id)}
                  >
                    {assignment.title}
                  </button>
                  <p className="mt-1 text-xs font-normal text-[var(--lk-muted)]">
                    {assignment.assignedByName}
                  </p>
                </th>
                <td>{className(assignment)}</td>
                <td className="whitespace-nowrap">
                  {assignment.dueDate ? formatDate(assignment.dueDate, locale) : t("noDueDate")}
                </td>
                <td>
                  <Badge
                    tone={
                      currentStatus === "overdue"
                        ? "danger"
                        : currentStatus === "completed"
                          ? "success"
                          : "info"
                    }
                  >
                    {t(currentStatus)}
                  </Badge>
                </td>
                <td className="min-w-40">
                  <Progress
                    value={assignment.progress.completed}
                    max={Math.max(1, assignment.progress.total)}
                    label={t("assignmentProgress", {
                      done: assignment.progress.completed,
                      total: assignment.progress.total,
                    })}
                  />
                </td>
                <td>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setDetail(assignment.id)}
                    aria-label={`${t("assignmentDetail")}: ${assignment.title}`}
                  >
                    {t("details")}
                  </Button>
                </td>
              </tr>
            );
          })}
        </WorkspaceTable>
      ) : (
        <EmptyState title={t("noAssignments")} />
      )}
      <Modal
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setDetail(null);
        }}
        title={t("assignmentDetail")}
        closeLabel={t("close")}
      >
        {selected && (
          <div className="space-y-6">
            <div className="flex items-start gap-5">
              <img
                src={selected.book.coverUrl}
                alt=""
                width={96}
                height={128}
                className="w-24 rounded-xl"
              />
              <div>
                <h3 className="text-xl font-bold">{selected.title}</h3>
                <p className="mt-2 text-sm">{className(selected)}</p>
                <p className="mt-2 text-sm text-[var(--lk-muted)]">
                  {t("dueDate")}:{" "}
                  {selected.dueDate ? formatDate(selected.dueDate, locale) : t("noDueDate")}
                </p>
                <div className="mt-3">
                  <Badge tone={displayStatus(selected) === "overdue" ? "danger" : "info"}>
                    {t(displayStatus(selected))}
                  </Badge>
                </div>
              </div>
            </div>
            <WorkspaceTable
              caption={t("completion")}
              headers={[t("name"), t("status"), t("quizScore")]}
            >
              {(state.assignmentKids[selected.id] ?? []).map((student) => (
                <tr key={student.kidId}>
                  <th scope="row" className="px-4 py-4">
                    {student.kidName}
                  </th>
                  <td>
                    {t(
                      student.status === "in_progress"
                        ? "inProgress"
                        : student.status === "completed"
                          ? "completed"
                          : student.status === "overdue"
                            ? "overdue"
                            : "assigned",
                    )}
                  </td>
                  <td>{student.quizScore === null ? t("noScore") : `${student.quizScore}%`}</td>
                </tr>
              ))}
            </WorkspaceTable>
          </div>
        )}
      </Modal>
    </>
  );
  if (compact)
    return (
      <WorkspaceSection
        title={t("assignments")}
        action={
          <Link
            href={`/deputy-dashboard/assignments${suffix}`}
            className="inline-flex min-h-12 items-center text-sm font-semibold underline"
          >
            {t("viewAll")}
          </Link>
        }
      >
        {body}
      </WorkspaceSection>
    );
  return (
    <>
      <WorkspaceHeading title={t("schoolAssignments")} description={t("assignmentLead")} />
      <WorkspaceSection title={t("assignments")}>{body}</WorkspaceSection>
      <WorkspaceDemoNote />
    </>
  );
}
