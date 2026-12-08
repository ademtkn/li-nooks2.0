"use client";
import { RedeemCodeRequest } from "@linooks/contracts";
import { Badge, Button, Input, Select, StatCard } from "@linooks/ui/components";
import { useState } from "react";
import { useWorkspace } from "./provider";
import {
  WorkspaceDemoNote,
  WorkspaceHeading,
  WorkspaceNotice,
  WorkspaceSection,
  useWorkspaceText,
} from "./shared-ui";

export function SchoolSubscription() {
  const { state } = useWorkspace("deputy");
  const t = useWorkspaceText();
  const [code, setCode] = useState("");
  const [plan, setPlan] = useState<"class" | "school">("class");
  const [preview, setPreview] = useState<{
    className: string;
    seats: number;
    plan: "class" | "school";
  } | null>(null);
  const [error, setError] = useState(false);
  return (
    <>
      <WorkspaceHeading title={t("subscription")} description={t("subscriptionLead")} />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label={t("currentPlan")} value={t("freePlan")} />
        <StatCard label={t("students")} value={Object.values(state.enrollments).flat().length} />
        <StatCard label={t("classes")} value={state.classes.length} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <WorkspaceSection title={t("planPreview")}>
          <form
            className="space-y-5"
            onSubmit={(event) => {
              event.preventDefault();
              const parsed = RedeemCodeRequest.safeParse({ code: code.trim().toUpperCase() });
              const classroom = parsed.success
                ? state.classes.find((row) => row.code === parsed.data.code)
                : undefined;
              if (!classroom) {
                setError(true);
                setPreview(null);
                return;
              }
              setPreview({
                className: classroom.name,
                seats:
                  plan === "school"
                    ? Object.values(state.enrollments).flat().length
                    : classroom.kidCount,
                plan,
              });
              setError(false);
            }}
          >
            <Input
              label={t("code")}
              value={code}
              required
              maxLength={64}
              onChange={(event) => {
                setCode(event.target.value);
                setError(false);
              }}
              hint={t("classCodeHint")}
            />
            <Select
              label={t("planPreview")}
              value={plan}
              onChange={(event) => setPlan(event.target.value as typeof plan)}
            >
              <option value="class">{t("classPlan")}</option>
              <option value="school">{t("schoolPlan")}</option>
            </Select>
            <Button type="submit">{t("previewPlan")}</Button>
            {error && <WorkspaceNotice error>{t("codeInvalid")}</WorkspaceNotice>}
          </form>
        </WorkspaceSection>
        <WorkspaceSection
          title={preview ? t(preview.plan === "class" ? "classPlan" : "schoolPlan") : t("details")}
        >
          {preview && (
            <div className="mb-5">
              <Badge tone="success">
                {t("codeMatched")}: {preview.className}
              </Badge>
              <p className="mt-4 text-2xl font-bold">
                {preview.seats}{" "}
                <span className="text-sm font-normal text-[var(--lk-muted)]">{t("seats")}</span>
              </p>
            </div>
          )}
          <ul className="space-y-4 text-sm">
            {(["planBooks", "planAssignments", "planReports", "planTeachers"] as const).map(
              (key) => (
                <li key={key} className="flex gap-3">
                  <span aria-hidden="true" className="font-bold text-[var(--lk-accent)]">
                    ✓
                  </span>
                  {t(key)}
                </li>
              ),
            )}
          </ul>
          <p className="mt-6 text-sm leading-7 text-[var(--lk-muted)]">{t("planNotice")}</p>
          <div className="mt-4">
            <Badge tone="info">{t("noPayment")}</Badge>
          </div>
        </WorkspaceSection>
      </div>
      <WorkspaceDemoNote />
    </>
  );
}
