import { PanelShell } from "@/components/panels/panel-shell";
import { TeacherDashboard } from "@/components/panels/teacher-dashboard";
import { type LocaleParams, pageMetadata, readLocale } from "@/lib/metadata";

export const generateMetadata = ({ params }: LocaleParams) =>
  pageMetadata(params, { title: "meta.dashboard.title", index: false });

export default async function DashboardPage({ params }: LocaleParams) {
  const locale = await readLocale(params);
  return (
    <PanelShell
      locale={locale}
      path="/dashboard"
      logoutHref="/login"
      nav={[{ label: "w984", href: "/dashboard" }, { label: "w988" }, { label: "w989" }]}
    >
      <TeacherDashboard />
    </PanelShell>
  );
}
