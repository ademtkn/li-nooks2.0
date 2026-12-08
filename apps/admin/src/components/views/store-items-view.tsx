"use client";

import { DataTable } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { storeCatalog } from "@/mocks/fixtures";

function avatarSrc(set: "free" | "paid", file: string) {
  const params = new URLSearchParams({ set, name: file });
  return `/media/avatar?${params.toString()}`;
}

export function StoreItemsView() {
  return (
    <div className="space-y-4">
      <PageHeader
        title="Mağaza"
        description="Avatar seti: ücretsiz 3, ücretli 13. Coin fiyatları sentetiktir; docs/12 fiyat yazmaz."
      />
      <DataTable
        rows={storeCatalog}
        rowKey={(row) => row.item.id}
        empty="Avatar yok."
        columns={[
          {
            key: "image",
            header: "Görsel",
            cell: (row) => (
              <img
                src={avatarSrc(row.set, row.file)}
                alt=""
                className="h-12 w-12 rounded-full object-cover"
              />
            ),
          },
          { key: "name", header: "Ad", cell: (row) => row.item.name },
          {
            key: "kind",
            header: "Tip",
            cell: () => <Badge tone="info">avatar</Badge>,
          },
          {
            key: "paid",
            header: "Ücret",
            cell: (row) =>
              row.item.price === 0 ? <Badge tone="good">Ücretsiz</Badge> : <Badge>Ücretli</Badge>,
          },
          { key: "price", header: "Coin", cell: (row) => row.item.price },
          { key: "file", header: "Dosya", cell: (row) => `${row.set}/${row.file}` },
        ]}
      />
    </div>
  );
}
