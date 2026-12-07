"use client";

import { DataTable } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatMoney } from "@/lib/format";
import { useMockQuery } from "@/lib/use-mock-query";
import { fetchSchool } from "@/mocks/api";
import { schoolDetail } from "@/mocks/fixtures";
import Link from "next/link";

export function SchoolDetailView({ schoolId }: { schoolId: string }) {
  const id = Number(schoolId);
  const detail = useMockQuery(["admin", "school", id], () => fetchSchool(id), schoolDetail(id));

  if (!detail) {
    return (
      <div className="space-y-3">
        <PageHeader title="Kurum bulunamadı" />
        <Link className="text-sm underline" href="/schools">
          Kurumlara dön
        </Link>
      </div>
    );
  }

  const { school, classes, teachers, subscription } = detail;

  return (
    <div className="space-y-6">
      <PageHeader
        title={school.name}
        description={`${school.country} · ${school.locales.join(", ")}`}
        actions={
          <Badge tone={school.status === "active" ? "good" : "neutral"}>{school.status}</Badge>
        }
      />
      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Abonelik</h2>
        {subscription ? (
          <p className="text-sm text-slate-600">
            {subscription.plan.name} ·{" "}
            {formatMoney(subscription.plan.price, subscription.plan.currency)} ·{" "}
            {subscription.status} · kaynak {subscription.source}. FinansLine bağlı değil.
          </p>
        ) : (
          <p className="text-sm text-slate-500">Abonelik kaydı yok.</p>
        )}
      </section>
      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Sınıflar</h2>
        <DataTable
          rows={classes}
          rowKey={(row) => row.id}
          empty="Sınıf yok."
          columns={[
            { key: "name", header: "Sınıf", cell: (row) => row.name },
            { key: "code", header: "Kod", cell: (row) => row.code },
            { key: "grade", header: "Kademe", cell: (row) => row.grade ?? "—" },
            { key: "kids", header: "Öğrenci", cell: (row) => row.kidCount },
          ]}
        />
      </section>
      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Öğretmenler</h2>
        <DataTable
          rows={teachers}
          rowKey={(row) => row.id}
          empty="Öğretmen yok."
          columns={[
            { key: "name", header: "Ad", cell: (row) => row.name },
            { key: "email", header: "E-posta", cell: (row) => row.email ?? "—" },
            { key: "status", header: "Durum", cell: (row) => row.status },
          ]}
        />
      </section>
      <p className="text-xs text-slate-500">
        Bitiş: {school.subscriptionExpiresAt ? formatDate(school.subscriptionExpiresAt) : "—"}
      </p>
    </div>
  );
}
