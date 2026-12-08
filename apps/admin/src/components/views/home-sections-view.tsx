"use client";

import { DataTable } from "@/components/data-table";
import { LaterNote, PageHeader } from "@/components/page-header";
import { homeSectionLabel } from "@/lib/format";
import { useMockQuery } from "@/lib/use-mock-query";
import { fetchHomeSections } from "@/mocks/api";
import { homeSections } from "@/mocks/fixtures";

export function HomeSectionsView() {
  const rows = useMockQuery(["admin", "home"], fetchHomeSections, homeSections);
  return (
    <div className="space-y-4">
      <PageHeader
        title="Ana sayfa bölümleri"
        description="Mobil ve web ana sayfasındaki kitap rafları."
      />
      <LaterNote>
        Örnek ana sayfa düzeni gösterilir. Sıralama düzenlemesi henüz bağlı değil.
      </LaterNote>
      <DataTable
        rows={rows}
        rowKey={(row) => row.id}
        empty="Bölüm yok."
        columns={[
          { key: "order", header: "Sıra", cell: (row) => row.order },
          { key: "type", header: "Tip", cell: (row) => homeSectionLabel(row.type) },
          { key: "title", header: "Başlık", cell: (row) => row.title },
          { key: "books", header: "Kitap", cell: (row) => row.books.length },
        ]}
      />
    </div>
  );
}
