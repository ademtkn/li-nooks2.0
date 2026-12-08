import { PanelShell } from "@/components/panels/panel-shell";
import { type LocaleParams, readLocale } from "@/lib/metadata";
import type { ReactNode } from "react";

export default async function SchoolLayout({
  params,
  children,
}: LocaleParams & { children: ReactNode }) {
  const locale = await readLocale(params);
  return (
    // biome-ignore lint/a11y/useValidAriaRole: PanelShell uses this domain prop to select its workspace navigation.
    <PanelShell locale={locale} role="deputy">
      {children}
    </PanelShell>
  );
}
