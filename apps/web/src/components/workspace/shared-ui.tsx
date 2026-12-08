"use client";
import { useI18n } from "@/i18n/client";
import { type WorkspaceCopyKey, workspaceText } from "@/lib/workspace-copy";
import { WorkspaceError } from "@/lib/workspace-store";
import { Badge, Card } from "@linooks/ui/components";
import type { ReactNode } from "react";

export function useWorkspaceText() {
  const { locale } = useI18n();
  return (key: WorkspaceCopyKey, params?: Record<string, string | number>) =>
    workspaceText(locale, key, params);
}
export function WorkspaceHeading({
  title,
  description,
  actions,
}: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
      <div className="max-w-2xl">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--lk-text)] sm:text-3xl">
          {title}
        </h1>
        {description && (
          <p className="mt-3 text-sm leading-7 text-[var(--lk-muted)]">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
export function WorkspaceSection({
  title,
  children,
  action,
}: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <Card className="min-w-0 p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </Card>
  );
}
export function WorkspaceTable({
  caption,
  headers,
  children,
}: { caption: string; headers: string[]; children: ReactNode }) {
  return (
    <section
      aria-label={caption}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: Keyboard focus allows horizontal table scrolling on narrow screens.
      tabIndex={0}
      className="overflow-x-auto rounded-xl border border-[var(--lk-border)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--lk-focus)]"
    >
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-[var(--lk-surface-muted)]">
          <tr>
            {headers.map((header) => (
              <th
                key={header}
                scope="col"
                className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-[var(--lk-muted)]"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--lk-border)] [&_td]:px-4 [&_td]:py-4">
          {children}
        </tbody>
      </table>
    </section>
  );
}
export function WorkspaceNotice({
  children,
  error = false,
}: { children: ReactNode; error?: boolean }) {
  if (!children) return null;
  return (
    <p
      role={error ? "alert" : "status"}
      className={`rounded-xl border px-4 py-3 text-sm leading-6 ${error ? "border-[var(--lk-danger)] text-[var(--lk-danger)]" : "border-[var(--lk-border)] bg-[var(--lk-surface-muted)] text-[var(--lk-text)]"}`}
    >
      {children}
    </p>
  );
}
export function WorkspaceDemoNote() {
  const t = useWorkspaceText();
  return (
    <p className="mt-8 flex items-start gap-2 text-xs leading-6 text-[var(--lk-muted)]">
      <Badge tone="info">Demo</Badge>
      {t("demo")}
    </p>
  );
}
export function workspaceErrorKey(error: unknown): WorkspaceCopyKey {
  return error instanceof WorkspaceError ? error.code : "invalid";
}
export function downloadWorkspaceFile(filename: string, contents: string, type: string) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
