"use client";

import { BookStudio } from "@/components/book-studio";
import { DataTable } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { formatDate } from "@/lib/format";
import { useLibrary } from "@/lib/library";
import { useMockQuery } from "@/lib/use-mock-query";
import { fetchRevisions } from "@/mocks/api";
import { revisions } from "@/mocks/fixtures";
import Link from "next/link";

export function BookEditView({ bookId }: { bookId: string }) {
  const id = Number(bookId);
  const library = useLibrary();
  const book = library.books.find((item) => item.id === id) ?? null;
  const history = useMockQuery(
    ["admin", "revisions", id],
    () => fetchRevisions(id),
    revisions.filter((item) => item.bookId === id),
  );

  if (!book && !library.ready) {
    return <PageHeader title="Kitap" description="Katalog açılıyor…" />;
  }

  if (!Number.isInteger(id) || id <= 0 || !book) {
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
    <div className="space-y-8">
      <BookStudio book={book} />
      <section className="space-y-3">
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
      </section>
    </div>
  );
}
