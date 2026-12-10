"use client";

import { DataTable } from "@/components/data-table";
import { LaterNote, PageHeader } from "@/components/page-header";
import { formatDate } from "@/lib/format";
import { useMockQuery } from "@/lib/use-mock-query";
import { fetchCoupons } from "@/mocks/api";
import { coupons } from "@/mocks/fixtures";

export function CouponsView() {
  const rows = useMockQuery(["admin", "coupons"], fetchCoupons, coupons);
  return (
    <div className="space-y-4">
      <PageHeader title="Kuponlar" description="İndirim kodları ve kullanım durumları." />
      <LaterNote>
        Örnek kayıtlar gösterilir. Kupon oluşturma ve düzenleme henüz bağlı değil.
      </LaterNote>
      <DataTable
        rows={rows}
        rowKey={(row) => row.id}
        empty="Kupon yok."
        columns={[
          { key: "code", header: "Kod", cell: (row) => row.code },
          { key: "plan", header: "Plan", cell: (row) => row.planId ?? "—" },
          {
            key: "off",
            header: "İndirim",
            cell: (row) => (row.discountPercent === null ? "—" : `%${row.discountPercent}`),
          },
          {
            key: "until",
            header: "Bitiş",
            cell: (row) => (row.validUntil ? formatDate(row.validUntil) : "Süresiz"),
          },
          {
            key: "used",
            header: "Kullanım",
            cell: (row) => `${row.redemptions} / ${row.maxRedemptions ?? "∞"}`,
          },
        ]}
      />
    </div>
  );
}
