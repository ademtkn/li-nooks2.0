"use client";

import { useI18n } from "@/i18n/client";
import { type StudentCopyKey, studentText } from "@/lib/student-copy";
import { formatDay, recentBooks } from "@/lib/student-logic";
import type { BookSummary, ReadingLog } from "@linooks/contracts";
import { Card, EmptyState, Progress, Tabs } from "@linooks/ui/components";
import Link from "next/link";
import { ApiSessionControls, ApiSessionGate } from "./api-session";
import { KidShell } from "./kid-shell";
import { useFavorites, useStudentBooks, useStudentLogs } from "./student-hooks";
import { StudentQuery } from "./student-query";

function Heart({ filled }: { filled: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.7 3 5.5 6.2 5.5c1.9 0 3.2 1 3.8 2.1.6-1.1 1.9-2.1 3.8-2.1 3.2 0 5 3.2 3.7 6.3C19.5 16.4 12 21 12 21" />
    </svg>
  );
}

type Tile = { id: number; title: string; coverUrl: string; lang?: string };

function LibraryTile({
  book,
  favorite,
  onToggle,
  children,
}: {
  book: Tile;
  favorite: boolean;
  onToggle: () => void;
  children?: React.ReactNode;
}) {
  const { locale } = useI18n();
  const text = (key: StudentCopyKey, params?: Record<string, string | number>) =>
    studentText(locale, key, params);
  return (
    <li
      data-theme="light"
      className="kid-card relative p-3 motion-safe:transition-transform motion-safe:hover:-translate-y-1"
    >
      <div className="relative aspect-[3/4] overflow-hidden rounded-[18px] bg-[var(--lk-surface-muted)]">
        <img
          src={book.coverUrl}
          alt=""
          width={300}
          height={400}
          className="h-full w-full object-cover"
        />
        <button
          type="button"
          className="kid-fav"
          aria-pressed={favorite}
          aria-label={text(favorite ? "favoriteRemove" : "favoriteAdd", { title: book.title })}
          onClick={onToggle}
        >
          <Heart filled={favorite} />
        </button>
      </div>
      <h2 lang={book.lang} className="mt-3 min-h-12 text-base font-extrabold leading-snug">
        {/* The link stretches over the whole card; the heart sits above it. */}
        <Link
          href={`/kid/book/${book.id}`}
          aria-label={text("openBook", { title: book.title })}
          className="kid-tile-link"
        >
          {book.title}
        </Link>
      </h2>
      {children}
    </li>
  );
}

function RecentTab({ logs }: { logs: ReadingLog[] }) {
  const { locale } = useI18n();
  const favorites = useFavorites();
  const items = recentBooks(logs);
  if (!items.length)
    return (
      <Card data-theme="light" className="kid-card p-8 text-center">
        {studentText(locale, "recentEmpty")}
      </Card>
    );
  return (
    <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
      {items.map((log) => (
        <LibraryTile
          key={log.bookId}
          book={{ id: log.bookId, title: log.title, coverUrl: log.coverUrl }}
          favorite={favorites.has(log.bookId)}
          onToggle={() => favorites.toggle(log.bookId)}
        >
          <p className="mt-2 flex flex-wrap items-center gap-2 text-xs font-bold text-[var(--lk-muted)]">
            <span className="kid-status" data-status={log.completed ? "completed" : "in_progress"}>
              {studentText(locale, log.completed ? "finished" : "inProgress")}
            </span>
            {studentText(locale, "lastRead", {
              date: formatDay(log.startedAt, locale),
            })}
          </p>
          {log.completed && (
            <Progress
              className="mt-3"
              label={studentText(locale, "percentDone", { percent: 100 })}
              value={100}
              showValue={false}
            />
          )}
        </LibraryTile>
      ))}
    </ul>
  );
}

function FavoriteTab({ books }: { books: BookSummary[] }) {
  const { locale } = useI18n();
  const favorites = useFavorites();
  const items = favorites.ids.flatMap((id) => books.find((book) => book.id === id) ?? []);
  if (!items.length)
    return (
      <Card data-theme="light" className="kid-card p-8 text-center">
        {studentText(locale, "favoriteEmpty")}
      </Card>
    );
  return (
    <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
      {items.map((book) => (
        <LibraryTile
          key={book.id}
          book={{
            id: book.id,
            title: book.title,
            coverUrl: book.coverUrl,
            lang: book.languageCode,
          }}
          favorite
          onToggle={() => favorites.toggle(book.id)}
        />
      ))}
    </ul>
  );
}

function DownloadedTab() {
  const { locale } = useI18n();
  return (
    <Card data-theme="light" className="kid-card">
      <EmptyState
        mascotPose="books"
        title={studentText(locale, "downloadedTitle")}
        description={studentText(locale, "downloadedBody")}
      />
    </Card>
  );
}

function LibraryContent() {
  const { locale } = useI18n();
  const logs = useStudentLogs();
  const books = useStudentBooks();
  const text = (key: StudentCopyKey) => studentText(locale, key);
  return (
    <KidShell path="/kid/library" libraryLink={false}>
      <ApiSessionControls />
      <h1 className="text-3xl font-black sm:text-5xl">{text("libraryTitle")}</h1>
      <p className="mb-6 mt-3 text-base text-[var(--lk-muted)] sm:text-lg">{text("libraryLead")}</p>
      <Tabs
        className="kid-tabs"
        label={text("libraryTabs")}
        items={[
          {
            value: "recent",
            label: text("tabRecent"),
            content: (
              <StudentQuery query={logs}>{(data) => <RecentTab logs={data} />}</StudentQuery>
            ),
          },
          {
            value: "favorite",
            label: text("tabFavorite"),
            content: (
              <StudentQuery query={books}>{(data) => <FavoriteTab books={data} />}</StudentQuery>
            ),
          },
          { value: "downloaded", label: text("tabDownloaded"), content: <DownloadedTab /> },
        ]}
      />
    </KidShell>
  );
}

export function StudentLibrary() {
  return (
    <ApiSessionGate path="/kid/library">
      <LibraryContent />
    </ApiSessionGate>
  );
}
