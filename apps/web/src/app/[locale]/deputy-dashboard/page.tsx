import { DeputyDashboard } from "@/components/panels/deputy-dashboard";
import { PanelShell } from "@/components/panels/panel-shell";
import { type LocaleParams, pageMetadata, readLocale } from "@/lib/metadata";

export const generateMetadata = ({ params }: LocaleParams) =>
  pageMetadata(params, {
    title: "meta.deputyDashboard.title",
    index: false,
  });

export default async function DeputyDashboardPage({ params }: LocaleParams) {
  const locale = await readLocale(params);
  return (
    <PanelShell
      locale={locale}
      path="/deputy-dashboard"
      logoutHref="/login-deputy"
      nav={[{ label: "w984", href: "/deputy-dashboard" }, { label: "w220" }, { label: "w258" }]}
    >
      <DeputyDashboard />
    </PanelShell>
  );
}
