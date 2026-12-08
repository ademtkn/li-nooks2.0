"use client";

import { DataTable } from "@/components/data-table";
import { LaterNote, PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/format";
import { useMockQuery } from "@/lib/use-mock-query";
import { fetchSchools } from "@/mocks/api";
import { schools } from "@/mocks/fixtures";
import Link from "next/link";

export function SchoolsView() {
  const rows = useMockQuery(["admin", "schools"], fetchSchools, schools);
  return (
    <div className="space-y-4">
      <PageHeader
        title="Kurumlar"
        description="Okullar, diller ve abonelik bitişi. Detay salt okunur."
      />
      <LaterNote>
        Örnek kurum kayıtları gösterilir. Sınıf ve öğretmen düzenleme henüz bağlı değil.
      </LaterNote>
      <DataTable
        rows={rows}
        rowKey={(row) => row.id}
        empty="Kurum yok."
        columns={[
          {
            key: "name",
            header: "Kurum",
            cell: (row) => (
              <Link className="font-medium hover:underline" href={`/schools/${row.id}`}>
                {row.name}
              </Link>
            ),
          },
          { key: "country", header: "Ülke", cell: (row) => row.country },
          { key: "locales", header: "Diller", cell: (row) => row.locales.join(", ") },
          {
            key: "status",
            header: "Durum",
            cell: (row) => (
              <Badge tone={row.status === "active" ? "good" : "neutral"}>{row.status}</Badge>
            ),
          },
          {
            key: "until",
            header: "Abonelik",
            cell: (row) =>
              row.subscriptionExpiresAt ? formatDate(row.subscriptionExpiresAt) : "—",
          },
        ]}
      />
    </div>
  );
}
