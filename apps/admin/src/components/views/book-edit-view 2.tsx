"use client";

import { DataTable } from "@/components/data-table";
import { LaterNote, PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { bookStatusLabel, bookStatusTone, formatDate, localeLabel } from "@/lib/format";
import { useMockQuery } from "@/lib/use-mock-query";
import { fetchBook, fetchRevisions } from "@/mocks/api";
import { books, revisions } from "@/mocks/fixtures";
import Link from "next/link";

export function BookEditView({ bookId }: { bookId: string }) {
  const id = Number(bookId);
  const known = books.find((book) => book.id === id) ?? null;
  const book = useMockQuery(["admin", "book", id], () => fetchBook(id), known);
  const history = useMockQuery(
    ["admin", "revisions", id],
    () => fetchRevisions(id),
    revisions.filter((item) => item.bookId === id),
  );

  if (!book) {
    return (
      <div className="space-y-3">
        <PageHeader title="Kitap bulunamadı" />
        <Link className="text-sm font-medium underline" href="/books">
          Kitaplara dön
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={book.title}
        description={`${localeLabel(book.languageCode)} · ${book.levelCode} · ${book.author?.name ?? "Yazar yok"}`}
        actions={<Badge tone={bookStatusTone(book.status)}>{bookStatusLabel(book.status)}</Badge>}
      />
      <LaterNote>
        Düzenleme sihirbazı Hafta 2'de bu sayfaya bağlanır. Yeni kayıt için{" "}
        <Link className="underline" href="/books/new">
          Book Studio
        </Link>
        .
      </LaterNote>
      <div className="grid gap-3 sm:grid-cols-3">
        <Info label="Sayfa" value={String(book.pageCount)} />
        <Info label="Ses" value={book.hasAudio ? "Var" : "Yok"} />
        <Info label="Quiz" value={book.quiz ? `${book.quiz.questionCount} soru` : "Yok"} />
      </div>
      <div className="space-y-3">
        <h2 className="text-sm font-semibold">Revizyonlar</h2>
        <DataTable
          rows={history}
          rowKey={(item) => item.id}
          empty="Revizyon yok."
          columns={[
            { key: "version", header: "Sürüm", cell: (item) => item.version },
            { key: "note", header: "Not", cell: (item) => item.note ?? "—" },
            { key: "at", header: "Tarih", cell: (item) => formatDate(item.createdAt) },
          ]}
        />
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-card border border-slate-200 bg-white px-4 py-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-sm font-medium">{value}</p>
    </div>
  );
}
