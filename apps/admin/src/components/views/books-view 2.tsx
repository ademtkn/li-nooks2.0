"use client";

import { DataTable } from "@/components/data-table";
import { LaterNote, PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { bookStatusLabel, bookStatusTone, localeLabel } from "@/lib/format";
import { useMockQuery } from "@/lib/use-mock-query";
import { type BookFilters, fetchBooks, filterBooks } from "@/mocks/api";
import { levels } from "@/mocks/fixtures";
import type { BookStatus, Locale } from "@linooks/contracts";
import Link from "next/link";
import { useMemo, useState } from "react";

const selectClass = "h-10 rounded-md border border-slate-200 bg-white px-3 text-sm text-brand-text";

export function BooksView() {
  const [q, setQ] = useState("");
  const [language, setLanguage] = useState<BookFilters["language"]>("all");
  const [level, setLevel] = useState("all");
  const [status, setStatus] = useState<BookFilters["status"]>("all");
  const [selected, setSelected] = useState<number[]>([]);
  const filters: BookFilters = { q, language, level, status };
  const initial = filterBooks(filters);
  const rows = useMockQuery(["admin", "books", filters], () => fetchBooks(filters), initial);

  const visibleIds = useMemo(() => rows.map((book) => book.id), [rows]);
  const allChecked = visibleIds.length > 0 && visibleIds.every((id) => selected.includes(id));

  function toggleAll() {
    setSelected(allChecked ? [] : visibleIds);
  }

  function toggle(id: number) {
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Kitaplar"
        description="Dil, seviye ve duruma göre süzülür. Toplu işlemler Hafta 2'de açılır."
        actions={
          <Button asChild>
            <Link href="/books/new">Yeni kitap</Link>
          </Button>
        }
      />
      <div className="grid gap-2 sm:grid-cols-4">
        <input
          className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm"
          placeholder="Başlık veya yazar"
          value={q}
          onChange={(event) => setQ(event.target.value)}
          aria-label="Kitap ara"
        />
        <select
          className={selectClass}
          aria-label="Dil"
          value={language}
          onChange={(event) => setLanguage(event.target.value as "all" | Locale)}
        >
          <option value="all">Tüm diller</option>
          <option value="ky">Кыргызча</option>
          <option value="ru">Русский</option>
          <option value="en">English</option>
        </select>
        <select
          className={selectClass}
          aria-label="Seviye"
          value={level}
          onChange={(event) => setLevel(event.target.value)}
        >
          <option value="all">Tüm seviyeler</option>
          {levels.map((item) => (
            <option key={item.id} value={item.code}>
              {item.code}
            </option>
          ))}
        </select>
        <select
          className={selectClass}
          aria-label="Durum"
          value={status}
          onChange={(event) => setStatus(event.target.value as "all" | BookStatus)}
        >
          <option value="all">Tüm durumlar</option>
          <option value="draft">Taslak</option>
          <option value="published">Yayında</option>
          <option value="archived">Arşiv</option>
        </select>
      </div>
      {selected.length > 0 ? (
        <LaterNote>{selected.length} seçili. Toplu yayınlama ve arşiv Hafta 2.</LaterNote>
      ) : null}
      <DataTable
        rows={rows}
        rowKey={(book) => book.id}
        empty="Bu süzgeçte kitap yok."
        columns={[
          {
            key: "pick",
            header: "Seç",
            cell: (book) => (
              <input
                type="checkbox"
                checked={selected.includes(book.id)}
                onChange={() => toggle(book.id)}
                aria-label={`${book.title} seç`}
              />
            ),
          },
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
      <label className="flex items-center gap-2 text-sm text-slate-600">
        <input type="checkbox" checked={allChecked} onChange={toggleAll} />
        Görünenlerin tümünü seç
      </label>
    </div>
  );
}
