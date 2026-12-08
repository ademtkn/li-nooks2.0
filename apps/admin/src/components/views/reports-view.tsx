"use client";

import { DataTable } from "@/components/data-table";
import { LaterNote, PageHeader } from "@/components/page-header";
import { formatNumber } from "@/lib/format";
import { useMockQuery } from "@/lib/use-mock-query";
import { fetchReport } from "@/mocks/api";
import { report } from "@/mocks/fixtures";

export function ReportsView() {
  const result = useMockQuery(["admin", "report"], fetchReport, report);
  return (
    <div className="space-y-4">
      <PageHeader
        title="Raporlar"
        description={`${result.title} · ${result.period.from} – ${result.period.to}`}
      />
      <LaterNote>
        Bu tablo örnek rapor verilerini gösterir; canlı raporlama henüz bağlı değil.
      </LaterNote>
      <DataTable
        rows={result.rows}
        rowKey={(row) => row.label}
        empty="Satır yok."
        columns={[
          { key: "label", header: "Gün", cell: (row) => row.label },
          {
            key: "books",
            header: "Kitap",
            cell: (row) => formatNumber(row.values.books_read ?? 0),
          },
          {
            key: "pages",
            header: "Sayfa",
            cell: (row) => formatNumber(row.values.pages_read ?? 0),
          },
          {
            key: "kids",
            header: "Aktif çocuk",
            cell: (row) => formatNumber(row.values.active_kids ?? 0),
          },
        ]}
      />
      <p className="text-sm text-slate-600">
        Toplam kitap {formatNumber(result.totals.books_read ?? 0)}, sayfa{" "}
        {formatNumber(result.totals.pages_read ?? 0)}.
      </p>
    </div>
  );
}
