"use client";
import { useI18n } from "@/i18n/client";
import { schoolSubscriptionState } from "@/lib/workspace-store";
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

export function SchoolSubscriptionSummary() {
  const { state } = useWorkspace("deputy");
  const { locale } = useI18n();
  const t = useWorkspaceText();
  const status = schoolSubscriptionState(state.school);
  const expires = state.school.subscriptionExpiresAt;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-lg font-bold">
          {t(status === "none" ? "noSubscription" : "premiumSubscription")}
        </p>
        <Badge
          tone={status === "active" ? "success" : status === "expired" ? "warning" : "neutral"}
        >
          {t(
            status === "active"
              ? "activeSubscription"
              : status === "expired"
                ? "expiredSubscription"
                : "freePlan",
          )}
        </Badge>
      </div>
      {expires && (
        <p className="text-sm">
          <span className="text-[var(--lk-muted)]">
            {t(status === "expired" ? "expiredOn" : "expiresOn")}:{" "}
          </span>
          <time dateTime={expires} className="font-semibold">
            {new Intl.DateTimeFormat(locale, {
              year: "numeric",
              month: "long",
              day: "numeric",
              timeZone: "UTC",
            }).format(new Date(expires))}
          </time>
        </p>
      )}
      <p className="text-xs leading-6 text-[var(--lk-muted)]">{t("subscriptionSnapshot")}</p>
    </div>
  );
}

export function SchoolSubscription() {
  const { state } = useWorkspace("deputy");
  const t = useWorkspaceText();
  const status = schoolSubscriptionState(state.school);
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
      <div className="mb-6 rounded-2xl border border-[var(--lk-border)] bg-[var(--lk-surface)] p-6">
        <SchoolSubscriptionSummary />
        <Button asChild className="mt-5" variant="outline">
          <a href="#school-plan-upgrade">{t("upgradePlan")}</a>
        </Button>
      </div>
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard
          label={t("currentPlan")}
          value={t(status === "none" ? "freePlan" : "premiumSubscription")}
        />
        <StatCard label={t("students")} value={Object.values(state.enrollments).flat().length} />
        <StatCard label={t("classes")} value={state.classes.length} />
      </div>
      <div id="school-plan-upgrade" className="grid scroll-mt-6 gap-6 lg:grid-cols-2">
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
                setPreview(null);
              }}
              hint={t("classCodeHint")}
            />
            <Select
              label={t("planPreview")}
              value={plan}
              onChange={(event) => {
                setPlan(event.target.value as typeof plan);
                setPreview(null);
              }}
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
