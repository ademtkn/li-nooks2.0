import { PanelShell } from "@/components/panels/panel-shell";
import { type LocaleParams, pageMetadata, readLocale } from "@/lib/metadata";
import type { ReactNode } from "react";
export const generateMetadata = ({ params }: LocaleParams) =>
  pageMetadata(params, { title: "meta.dashboard.title", index: false });
export default async function TeacherLayout({
  params,
  children,
}: LocaleParams & { children: ReactNode }) {
  const locale = await readLocale(params);
  const workspaceRole = "teacher" as const;
  return (
    <PanelShell locale={locale} role={workspaceRole}>
      {children}
    </PanelShell>
  );
}
