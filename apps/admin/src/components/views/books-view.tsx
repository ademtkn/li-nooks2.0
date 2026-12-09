"use client";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { DataTable } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { demoCover } from "@/lib/book-cover";
import { bookStatusLabel, bookStatusTone, formatDate, localeLabel } from "@/lib/format";
import { useLibrary } from "@/lib/library";
import type { LibraryBook } from "@/lib/library-types";
import { type BookFilters, filterBooks } from "@/mocks/api";
import { categories, levels } from "@/mocks/fixtures";
import type { BookStatus, Category, Locale } from "@linooks/contracts";
import Link from "next/link";
import { useState } from "react";

const selectClass = "h-10 rounded-md border border-slate-200 bg-white px-3 text-sm text-brand-text";

type Pending = {
  kind: "delete" | "archive" | "publish";
  ids: number[];
  title: string;
  danger: boolean;
} | null;

function categoryLabel(category: Category) {
  return category.title.ky || category.title.en || category.title.ru || "Kategori";
}

export function BooksView() {
  const library = useLibrary();
  const [q, setQ] = useState("");
  const [language, setLanguage] = useState<BookFilters["language"]>("all");
  const [level, setLevel] = useState("all");
  const [status, setStatus] = useState<BookFilters["status"]>("all");
  const [categoryId, setCategoryId] = useState<BookFilters["categoryId"]>("all");
  const [selected, setSelected] = useState<number[]>([]);
  const [pending, setPending] = useState<Pending>(null);
  const filters: BookFilters = { q, language, level, status, categoryId };
  const rows = filterBooks(filters, library.books);
  const visibleIds = rows.map((book) => book.id);
  const allChecked = visibleIds.length > 0 && visibleIds.every((id) => selected.includes(id));

  function toggleAll() {
    setSelected(allChecked ? [] : visibleIds);
  }

  function toggle(id: number) {
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  function ask(kind: "delete" | "archive" | "publish", ids: number[]) {
    setPending({
      kind,
      ids,
      danger: kind !== "publish",
      title:
        kind === "delete"
          ? "Silinsin mi?"
          : kind === "archive"
            ? "Arşivlensin mi?"
            : "Yayınlansın mı?",
    });
  }

  function confirm() {
    if (!pending) return;
    if (pending.kind === "delete") library.remove(pending.ids);
    if (pending.kind === "archive") library.setStatus(pending.ids, "archived");
    if (pending.kind === "publish") library.setStatus(pending.ids, "published");
    setSelected((current) => current.filter((id) => !pending.ids.includes(id)));
    setPending(null);
  }

  const pendingNames = pending
    ? library.books.filter((book) => pending.ids.includes(book.id)).map((book) => book.title)
    : [];
  const pendingBody =
    pendingNames.length === 1
      ? `«${pendingNames[0]}» bu tarayıcıdaki mock katalogda güncellenir.`
      : `${pendingNames.length} kitap bu tarayıcıdaki mock katalogda güncellenir.`;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Kitaplar"
        description="Dil, seviye, durum ve kategoriye göre süzülür. Arama başlık ve yazara bakar."
        actions={
          <Button asChild>
            <Link href="/books/new">Yeni kitap</Link>
          </Button>
        }
      />
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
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
        <select
          className={selectClass}
          aria-label="Kategori"
          value={categoryId === "all" ? "all" : String(categoryId)}
          onChange={(event) => {
            const value = event.target.value;
            setCategoryId(value === "all" ? "all" : Number(value));
          }}
        >
          <option value="all">Tüm kategoriler</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {categoryLabel(category)}
            </option>
          ))}
        </select>
      </div>
      {selected.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 rounded-card border border-slate-200 bg-white px-4 py-3">
          <span className="text-sm font-medium">{selected.length} seçili</span>
          <Button size="sm" variant="outline" onClick={() => ask("archive", selected)}>
            Arşivle
          </Button>
          <Button size="sm" variant="danger" onClick={() => ask("delete", selected)}>
            Sil
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setSelected([])}>
            Seçimi kaldır
          </Button>
        </div>
      ) : null}
      <DataTable
        rows={rows}
        rowKey={(book) => book.id}
        empty="Bu süzgeçte kitap yok."
        columns={[
          {
            key: "pick",
            header: (
              <input
                type="checkbox"
                checked={allChecked}
                onChange={toggleAll}
                aria-label="Görünenlerin tümünü seç"
              />
            ),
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
            key: "cover",
            header: "Kapak",
            cell: (book) => (
              <img
                src={book.coverUrl || demoCover(book.title)}
                alt=""
                className="h-16 w-12 rounded-lg object-cover"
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
          {
            key: "chips",
            header: "Dil / seviye",
            cell: (book) => (
              <span className="flex flex-wrap gap-1">
                <Badge tone="info">{localeLabel(book.languageCode)}</Badge>
                <Badge>{book.levelCode}</Badge>
              </span>
            ),
          },
          { key: "pages", header: "Sayfa", cell: (book) => book.pageCount },
          {
            key: "status",
            header: "Durum",
            cell: (book) => (
              <Badge tone={bookStatusTone(book.status)}>{bookStatusLabel(book.status)}</Badge>
            ),
          },
          {
            key: "updated",
            header: "Güncelleme",
            cell: (book) => formatDate(book.updatedAt),
          },
          {
            key: "actions",
            header: "İşlem",
            className: "whitespace-nowrap",
            cell: (book) => <RowActions book={book} onAsk={ask} />,
          },
        ]}
      />
      <ConfirmDialog
        open={pending !== null}
        title={pending?.title ?? ""}
        body={pending ? pendingBody : ""}
        confirmLabel={
          pending?.kind === "delete" ? "Sil" : pending?.kind === "archive" ? "Arşivle" : "Yayınla"
        }
        danger={pending?.danger ?? false}
        onConfirm={confirm}
        onClose={() => setPending(null)}
      />
    </div>
  );
}

function RowActions({
  book,
  onAsk,
}: {
  book: LibraryBook;
  onAsk: (kind: "delete" | "archive" | "publish", ids: number[]) => void;
}) {
  return (
    <span className="flex flex-wrap gap-1">
      <Button asChild size="sm" variant="outline">
        <Link href={`/books/${book.id}/edit`}>Düzenle</Link>
      </Button>
      {book.status !== "published" ? (
        <Button asChild size="sm" variant="outline">
          <Link href={`/books/${book.id}/edit`}>Yayın kontrolü</Link>
        </Button>
      ) : null}
      {book.status !== "archived" ? (
        <Button size="sm" variant="outline" onClick={() => onAsk("archive", [book.id])}>
          Arşivle
        </Button>
      ) : null}
      <Button size="sm" variant="ghost" onClick={() => onAsk("delete", [book.id])}>
        Sil
      </Button>
    </span>
  );
}
