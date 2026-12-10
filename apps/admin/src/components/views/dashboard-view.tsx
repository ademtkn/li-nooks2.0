"use client";

import { DataTable } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { StatCard } from "@linooks/ui/components";
import { ArrowUpRight, BookOpen, Building2, GraduationCap, Plus, Users } from "lucide-react";
import Link from "next/link";

const statsKey = ["admin", "stats"] as const;

export function DashboardView() {
  const stats = useMockQuery(statsKey, fetchStats, dashboardStats);
  const library = useLibrary();
  const published = library.books.filter((book) => book.status === "published").length;
  const drafts = library.books.filter((book) => book.status === "draft").length;
  const archived = library.books.length - published - drafts;
  const recent = [...library.books]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 6);

  return (
    <div className="space-y-8">
      <PageHeader
        title="İçeriğe genel bakış"
        description="Kütüphaneyi düzenleyin, yeni kitaplar hazırlayın ve kurumlarınıza göz atın."
        actions={
          <Button asChild>
            <Link href="/books/new">
              <Plus className="h-4 w-4" /> Yeni kitap oluştur
            </Link>
          </Button>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Toplam kitap"
          value={formatNumber(library.books.length)}
          detail={`${formatNumber(published)} kitap yayında`}
          icon={<BookOpen className="h-5 w-5" />}
        />
        <StatCard
          label="Kurumlar"
          value={formatNumber(stats.institutions)}
          detail={`${formatNumber(stats.classes)} sınıf`}
          icon={<Building2 className="h-5 w-5" />}
        />
        <StatCard
          label="Öğretmenler"
          value={formatNumber(stats.teachers)}
          detail="Sentetik demo kayıtları"
          icon={<GraduationCap className="h-5 w-5" />}
        />
        <StatCard
          label="Okuyucular"
          value={formatNumber(stats.kids)}
          detail={`${formatNumber(stats.parents)} veli hesabı`}
          icon={<Users className="h-5 w-5" />}
        />
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(280px,1fr)]">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <CardTitle>Katalog durumu</CardTitle>
            <Badge tone="info">Bu tarayıcı</Badge>
          </CardHeader>
          <CardContent className="space-y-5">
            {[
              { name: "Yayında", count: published, color: "var(--lk-accent)" },
              { name: "Hazırlanıyor", count: drafts, color: "var(--lk-highlight)" },
              { name: "Arşiv", count: archived, color: "var(--lk-muted)" },
            ].map((item) => (
              <div key={item.name}>
                <div className="mb-2 flex justify-between text-xs">
                  <span className="font-medium">{item.name}</span>
                  <span className="font-semibold tabular-nums">{item.count}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${(item.count / Math.max(1, library.books.length)) * 100}%`,
                      background: item.color,
                    }}
                  />
                </div>
              </div>
            ))}
            <p className="text-xs leading-5 text-slate-500">
              Demo katalog. Buradaki değişiklikler canlı okuyucu kitaplarını etkilemez.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Bir sonraki kitabınızı hazırlayın</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <p className="text-sm leading-6 text-slate-500">
              Book Studio, bilgiden son kontrole kadar beş adımı tek bir yerde toplar.
            </p>
            <ol className="space-y-3">
              {[
                "Bilgileri ve kapağı ekleyin",
                "Sayfaları, sesi ve quiz'i hazırlayın",
                "Önizleyin, kontrol edin ve kaydedin",
              ].map((label, index) => (
                <li key={label} className="flex items-center gap-3 text-xs">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-slate-100 font-semibold">
                    {index + 1}
                  </span>
                  {label}
                </li>
              ))}
            </ol>
            <Button asChild variant="outline" className="w-full">
              <Link href="/books/new">
                Book Studio'yu aç <ArrowUpRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">Son güncellenen kitaplar</h2>
            <p className="mt-1 text-xs text-slate-500">Demo çalışma alanındaki son altı kayıt</p>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href="/books">
              Tüm kütüphane <ArrowUpRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
        <DataTable
          rows={recent}
          rowKey={(book) => book.id}
          empty="Henüz kitap yok. İlk kitabınızı Book Studio'da oluşturun."
          columns={[
            {
              key: "title",
              header: "Kitap",
              cell: (book) => (
                <Link className="font-semibold hover:underline" href={`/books/${book.id}/edit`}>
                  {book.title}
                </Link>
              ),
            },
            { key: "lang", header: "Dil", cell: (book) => localeLabel(book.languageCode) },
            { key: "level", header: "Seviye", cell: (book) => <Badge>{book.levelCode}</Badge> },
            { key: "pages", header: "Sayfa", cell: (book) => book.pageCount },
            {
              key: "status",
              header: "Durum",
              cell: (book) => (
                <Badge tone={bookStatusTone(book.status)}>{bookStatusLabel(book.status)}</Badge>
              ),
            },
          ]}
        />
      </section>
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="text-sm font-semibold">
              Gelir görünümü{" "}
              <span className="ml-2">
                <Badge>Demo</Badge>
              </span>
            </p>
            <p className="mt-1 text-xs text-slate-500">
              FinansLine bağlı değil. Tutarlar örnektir; ödeme alınmaz.
            </p>
          </div>
          <div className="flex gap-8">
            <div>
              <p className="text-xs text-slate-500">Bu ay</p>
              <p className="mt-1 text-lg font-semibold tabular-nums">
                {formatMoney(stats.revenueThisMonth)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Aktif abonelik</p>
              <p className="mt-1 text-lg font-semibold tabular-nums">
                {formatNumber(stats.activeSubscriptions)}
              </p>
            </div>
          </div>
          <Button asChild variant="outline">
            <Link href="/wallet">Cüzdanı incele</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
