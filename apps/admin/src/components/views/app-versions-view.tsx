"use client";

import { DataTable } from "@/components/data-table";
import { LaterNote, PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { useMockQuery } from "@/lib/use-mock-query";
import { fetchAppVersions } from "@/mocks/api";
import { appVersions } from "@/mocks/fixtures";

export function AppVersionsView() {
  const rows = useMockQuery(["admin", "versions"], fetchAppVersions, appVersions);
  return (
    <div className="space-y-4">
      <PageHeader title="Uygulama sürümleri" description="iOS ve Android minimum / güncel sürüm." />
      <LaterNote>Örnek sürüm kayıtları gösterilir. Sürüm düzenleme henüz bağlı değil.</LaterNote>
      <DataTable
        rows={rows}
        rowKey={(row) => row.id}
        empty="Sürüm yok."
        columns={[
          { key: "platform", header: "Platform", cell: (row) => row.platform },
          { key: "min", header: "Minimum", cell: (row) => row.minVersion },
          { key: "latest", header: "Güncel", cell: (row) => row.latestVersion },
          {
            key: "force",
            header: "Zorunlu",
            cell: (row) => (
              <Badge tone={row.forceUpdate ? "bad" : "neutral"}>
                {row.forceUpdate ? "Evet" : "Hayır"}
              </Badge>
            ),
          },
          { key: "message", header: "Mesaj", cell: (row) => row.updateMessage ?? "—" },
        ]}
      />
    </div>
  );
}
