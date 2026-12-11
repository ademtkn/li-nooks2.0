"use client";
import { USE_API } from "@/lib/kid-api-config";
import { type ReportDimension, type WorkspaceRole, reportCsv } from "@/lib/workspace-store";
import { ReportRequest, type ReportResult } from "@linooks/contracts";
import { Button, EmptyState, Input, Select, StatCard } from "@linooks/ui/components";
import { useEffect, useState } from "react";
import { ApiWorkspaceReports } from "./api-reports";
import { useWorkspace } from "./provider";
import {
  WorkspaceDemoNote,
  WorkspaceHeading,
  WorkspaceNotice,
  WorkspaceSection,
  WorkspaceTable,
  downloadWorkspaceFile,
  useWorkspaceText,
} from "./shared-ui";

const metrics = [
  "books_read",
  "listen_minutes",
  "pages_read",
  "quizzes_taken",
  "avg_quiz_score",
  "active_kids",
] as const;
const metricLabels = {
  books_read: "books",
  listen_minutes: "minutes",
  pages_read: "pages",
  quizzes_taken: "quizzes",
  avg_quiz_score: "score",
  active_kids: "active",
} as const;
export function WorkspaceReports({
  role,
  initialClassId,
}: { role: WorkspaceRole; initialClassId?: number }) {
  return USE_API ? (
    <ApiWorkspaceReports role={role} />
  ) : (
    <MockWorkspaceReports role={role} initialClassId={initialClassId} />
  );
}
function MockWorkspaceReports({
  role,
  initialClassId,
}: { role: WorkspaceRole; initialClassId?: number }) {
  const { store, actor, state } = useWorkspace(role);
  const t = useWorkspaceText();
  const [preset, setPreset] = useState<"today" | "week" | "month" | "custom">("month");
  const initialClass = state.classes.some((row) => row.id === initialClassId)
    ? String(initialClassId)
    : "";
  const [classId, setClassId] = useState(initialClass);
  useEffect(() => {
    setClassId(initialClass);
  }, [initialClass]);
  const [teacherId, setTeacherId] = useState("");
  const [dimension, setDimension] = useState<ReportDimension>("day");
  const [from, setFrom] = useState("2026-12-01");
  const [to, setTo] = useState("2026-12-07");
  const [dates, setDates] = useState({ from: "2026-12-01", to: "2026-12-07" });
  const [error, setError] = useState(false);
  const [notice, setNotice] = useState("");
  const filteredClasses = state.classes.filter(
    (row) => !teacherId || row.teacherId === Number(teacherId),
  );
  const request = ReportRequest.parse({
    period: {
      preset,
      ...(preset === "custom"
        ? { from: `${dates.from}T00:00:00.000Z`, to: `${dates.to}T23:59:59.999Z` }
        : {}),
    },
    metrics: [...metrics],
    classId: classId ? Number(classId) : undefined,
    schoolId: actor.schoolId,
  });
  const report = store.report(actor, request, dimension, teacherId ? Number(teacherId) : undefined);
  const rowLabel = (label: string) =>
    dimension === "weekday"
      ? t((["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const)[Number(label)])
      : dimension === "category"
        ? t(label as "nature" | "adventure" | "friendship")
        : label;
  const localizedReport: ReportResult = {
    ...report,
    title: t("reportTitle"),
    rows: report.rows.map((row) => ({ ...row, label: rowLabel(row.label) })),
  };
  const download = (format: "csv" | "json") => {
    downloadWorkspaceFile(
      `linooks-demo-report.${format}`,
      format === "csv" ? reportCsv(localizedReport) : JSON.stringify(localizedReport, null, 2),
      format === "csv" ? "text/csv;charset=utf-8" : "application/json",
    );
    setNotice(t("exportReady"));
  };
  return (
    <>
      <WorkspaceHeading
        title={t("reports")}
        description={t("reportLead")}
        actions={
          <>
            <Button variant="outline" onClick={() => download("csv")}>
              {t("exportCsv")}
            </Button>
            <Button variant="outline" onClick={() => download("json")}>
              {t("exportJson")}
            </Button>
          </>
        }
      />
      <WorkspaceSection title={t("period")}>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Select
            label={t("period")}
            value={preset}
            onChange={(event) => {
              setPreset(event.target.value as typeof preset);
              setNotice("");
            }}
          >
            <option value="today">{t("today")}</option>
            <option value="week">{t("week")}</option>
            <option value="month">{t("month")}</option>
            <option value="custom">{t("custom")}</option>
          </Select>
          {role === "deputy" && (
            <Select
              label={t("teacher")}
              value={teacherId}
              onChange={(event) => {
                setTeacherId(event.target.value);
                setClassId("");
              }}
            >
              <option value="">{t("allTeachers")}</option>
              {state.teachers.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.name}
                </option>
              ))}
            </Select>
          )}
          <Select
            label={t("classes")}
            value={classId}
            onChange={(event) => setClassId(event.target.value)}
          >
            <option value="">{t("allClasses")}</option>
            {filteredClasses.map((row) => (
              <option key={row.id} value={row.id}>
                {row.name}
              </option>
            ))}
          </Select>
          <Select
            label={t("grouping")}
            value={dimension}
            onChange={(event) => setDimension(event.target.value as ReportDimension)}
          >
            <option value="day">{t("daily")}</option>
            <option value="weekday">{t("weekday")}</option>
            <option value="category">{t("category")}</option>
            <option value="class">{t("classComparison")}</option>
            {role === "deputy" && <option value="teacher">{t("teacherComparison")}</option>}
          </Select>
        </div>
        {preset === "custom" && (
          <form
            className="mt-5 flex flex-wrap items-end gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              const validation = ReportRequest.safeParse({
                period: {
                  preset: "custom",
                  from: `${from}T00:00:00.000Z`,
                  to: `${to}T23:59:59.999Z`,
                },
                metrics: [...metrics],
              });
              if (!validation.success || from > to) {
                setError(true);
                return;
              }
              setDates({ from, to });
              setError(false);
            }}
          >
            <Input
              label={t("from")}
              type="date"
              required
              value={from}
              onChange={(event) => setFrom(event.target.value)}
            />
            <Input
              label={t("to")}
              type="date"
              required
              value={to}
              onChange={(event) => setTo(event.target.value)}
            />
            <Button type="submit">{t("apply")}</Button>
          </form>
        )}
        {error && (
          <div className="mt-4">
            <WorkspaceNotice error>{t("reportInvalid")}</WorkspaceNotice>
          </div>
        )}
        <p className="mt-4 text-xs text-[var(--lk-muted)]">
          {report.period.from.slice(0, 10)} — {report.period.to.slice(0, 10)}
        </p>
      </WorkspaceSection>
      <div className="my-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {metrics.map((metric) => (
          <StatCard
            key={metric}
            label={t(metricLabels[metric])}
            value={
              metric === "avg_quiz_score" ? `${report.totals[metric]}%` : report.totals[metric]
            }
          />
        ))}
      </div>
      <WorkspaceSection title={t("reportTitle")}>
        {!report.rows.length ? (
          <EmptyState title={t("noActivity")} description={t("noActivityLead")} />
        ) : (
          <WorkspaceTable
            caption={t("reportTitle")}
            headers={[t("grouping"), ...metrics.map((key) => t(metricLabels[key]))]}
          >
            {report.rows.map((row, index) => (
              // Contract labels may repeat; report groups have a deterministic sorted position.
              <tr key={`${dimension}:${row.label}:${index}`}>
                <th scope="row" className="whitespace-nowrap px-4 py-4 font-semibold">
                  {rowLabel(row.label)}
                </th>
                {metrics.map((key) => (
                  <td key={key} className="tabular-nums">
                    {row.values[key]}
                    {key === "avg_quiz_score" ? "%" : ""}
                  </td>
                ))}
              </tr>
            ))}
          </WorkspaceTable>
        )}
      </WorkspaceSection>
      {notice && (
        <div className="mt-5">
          <WorkspaceNotice>{notice}</WorkspaceNotice>
        </div>
      )}
      <WorkspaceDemoNote />
    </>
  );
}
