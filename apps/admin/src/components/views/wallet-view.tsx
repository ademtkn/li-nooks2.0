"use client";

import { DataTable } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatMoney, formatNumber } from "@/lib/format";
import { useMockQuery } from "@/lib/use-mock-query";
import { fetchWallet } from "@/mocks/api";
import { dashboardStats, invoices, subscriptions } from "@/mocks/fixtures";

const initial = {
  revenueThisMonth: dashboardStats.revenueThisMonth,
  mrr: dashboardStats.mrr,
  subscriptions,
  invoices,
};

export function WalletView() {
  const wallet = useMockQuery(["admin", "wallet"], fetchWallet, initial);
  return (
    <div className="space-y-6">
      <PageHeader title="Cüzdan" description="Gelir, abonelik ve fatura iskeleti." />
      <div className="rounded-card border border-brand-sun/50 bg-brand-sun/20 px-4 py-3 text-sm text-brand-dark">
        FinansLine bağlantısı MVP sonrasına ertelendi. Bu ekrandaki rakamlar mock ve kaynak alanı
        manual.
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-card border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs text-slate-500">Bu ay</p>
          <p className="text-xl font-semibold">{formatMoney(wallet.revenueThisMonth)}</p>
        </div>
        <div className="rounded-card border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs text-slate-500">MRR</p>
          <p className="text-xl font-semibold">{formatMoney(wallet.mrr)}</p>
        </div>
      </div>
      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Abonelikler</h2>
        <DataTable
          rows={wallet.subscriptions}
          rowKey={(row) => row.id}
          empty="Abonelik yok."
          columns={[
            { key: "plan", header: "Plan", cell: (row) => row.plan.name },
            {
              key: "status",
              header: "Durum",
              cell: (row) => <Badge tone="good">{row.status}</Badge>,
            },
            { key: "source", header: "Kaynak", cell: (row) => row.source },
            {
              key: "seats",
              header: "Koltuk",
              cell: (row) =>
                row.seatsMax
                  ? `${formatNumber(row.seatsUsed ?? 0)} / ${formatNumber(row.seatsMax)}`
                  : "—",
            },
          ]}
        />
      </section>
      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Faturalar</h2>
        <DataTable
          rows={wallet.invoices}
          rowKey={(row) => row.id}
          empty="Fatura yok."
          columns={[
            { key: "id", header: "No", cell: (row) => row.id },
            {
              key: "amount",
              header: "Tutar",
              cell: (row) => formatMoney(row.amount, row.currency),
            },
            { key: "status", header: "Durum", cell: (row) => row.status },
            { key: "at", header: "Tarih", cell: (row) => formatDate(row.issuedAt) },
          ]}
        />
      </section>
    </div>
  );
}
