"use client";

import { DataTable } from "@/components/data-table";
import { LaterNote, PageHeader } from "@/components/page-header";
import { useMockQuery } from "@/lib/use-mock-query";
import { fetchCoinSettings } from "@/mocks/api";
import { coinSettings } from "@/mocks/fixtures";

export function CoinSettingsView() {
  const rows = useMockQuery(["admin", "coins"], fetchCoinSettings, coinSettings);
  return (
    <div className="space-y-4">
      <PageHeader
        title="Coin ayarları"
        description="Kazanım kuralları. PATCH /admin/coin-settings Hafta 5–6."
      />
      <LaterNote>Tutarlar salt okunur.</LaterNote>
      <DataTable
        rows={rows}
        rowKey={(row) => row.id}
        empty="Kural yok."
        columns={[
          { key: "action", header: "Eylem", cell: (row) => row.action },
          { key: "amount", header: "Coin", cell: (row) => row.amount },
          { key: "description", header: "Açıklama", cell: (row) => row.description },
        ]}
      />
    </div>
  );
}
