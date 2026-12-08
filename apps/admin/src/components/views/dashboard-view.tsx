"use client";

import { DataTable } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  bookStatusLabel,
  bookStatusTone,
  formatMoney,
  formatNumber,
  localeLabel,
} from "@/lib/format";
import { useLibrary } from "@/lib/library";
import { useMockQuery } from "@/lib/use-mock-query";
import { fetchStats } from "@/mocks/api";
import { dashboardStats } from "@/mocks/fixtures";
import Link from "next/link";

const statsKey = ["admin", "stats"] as const;

export function DashboardView() {
  const stats = useMockQuery(statsKey, fetchStats, dashboardStats);
  const library = useLibrary();
  const published = library.books.filter((book) => book.status === "published").length;

  const cards = [
    ["Kitap", `${formatNumber(published)} / ${formatNumber(library.books.length)} yayında`],
    ["Kurum", formatNumber(stats.institutions)],
    ["Sınıf", formatNumber(stats.classes)],
    ["Öğretmen", formatNumber(stats.teachers)],
    ["Çocuk", formatNumber(stats.kids)],
    ["Veli", formatNumber(stats.parents)],
    ["Bu ay", formatMoney(stats.revenueThisMonth)],
    ["MRR", formatMoney(stats.mrr)],
    ["Abonelik", formatNumber(stats.activeSubscriptions)],
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Özet"
        description="Mock katalog. Rakamlar sentetiktir ve FinansLine'a bağlı değildir."
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map(([label, value]) => (
          <Card key={label}>
            <CardContent className="py-4">
              <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
              <p className="mt-1 text-xl font-semibold">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="space-y-3">
        <h2 className="text-sm font-semibold">Katalog</h2>
        <DataTable
          rows={library.books}
          rowKey={(book) => book.id}
          empty="Kitap yok."
          columns={[
            {
              key: "title",
              header: "Kitap",
              cell: (book) => (
                <Link className="font-medium hover:underline" href={`/books/${book.id}/edit`}>
                  {book.title}
                </Link>
              ),
            },
            { key: "lang", header: "Dil", cell: (book) => localeLabel(book.languageCode) },
            { key: "level", header: "Seviye", cell: (book) => book.levelCode },
            {
              key: "status",
              header: "Durum",
              cell: (book) => (
                <Badge tone={bookStatusTone(book.status)}>{bookStatusLabel(book.status)}</Badge>
              ),
            },
          ]}
        />
      </div>
    </div>
  );
}
