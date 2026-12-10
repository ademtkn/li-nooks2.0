"use client";

import { DataTable } from "@/components/data-table";
import { LaterNote, PageHeader } from "@/components/page-header";
import { formatMoney } from "@/lib/format";
import { useMockQuery } from "@/lib/use-mock-query";
import { fetchPlans } from "@/mocks/api";
import { plans } from "@/mocks/fixtures";

export function PlansView() {
  const rows = useMockQuery(["admin", "plans"], fetchPlans, plans);
  return (
    <div className="space-y-4">
      <PageHeader title="Planlar" description="Abonelik katmanları. Ödeme bağlantısı yok." />
      <LaterNote>
        Planlar demo verisidir. Fiyat düzenleme ve gerçek ödeme işlemleri henüz bağlı değil.
      </LaterNote>
      <DataTable
        rows={rows}
        rowKey={(row) => row.id}
        empty="Plan yok."
        columns={[
          { key: "name", header: "Plan", cell: (row) => row.name },
          { key: "tier", header: "Katman", cell: (row) => row.tier },
          { key: "price", header: "Fiyat", cell: (row) => formatMoney(row.price, row.currency) },
          { key: "days", header: "Gün", cell: (row) => row.durationDays },
          { key: "features", header: "İçerik", cell: (row) => row.features.join(" · ") },
        ]}
      />
    </div>
  );
}
