"use client";

import { demoCover } from "@/lib/book-cover";
import { nowOffset } from "@/lib/format";
import type { LibraryBook } from "@/lib/library-types";
import { languages, levels, librarySeed } from "@/mocks/fixtures";
import { BookDetail, type BookStatus } from "@linooks/contracts";
import { type ReactNode, createContext, useContext, useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "ln_admin_library_v1";

type LibraryApi = {
  books: LibraryBook[];
  ready: boolean;
  setStatus: (ids: number[], status: BookStatus) => void;
  remove: (ids: number[]) => void;
  upsert: (book: LibraryBook) => void;
};

const LibraryContext = createContext<LibraryApi | null>(null);

function numberList(value: unknown, fallback: number[]) {
  if (!Array.isArray(value) || !value.every((item) => typeof item === "number")) return fallback;
  return value;
}

function reviveBook(value: unknown): LibraryBook | null {
  const candidate =
    value && typeof value === "object" && "coverUrl" in value && !value.coverUrl
      ? {
          ...value,
          coverUrl: demoCover(
            "title" in value && typeof value.title === "string" ? value.title : "Demo kitap",
          ),
        }
      : value;
  const parsed = BookDetail.safeParse(candidate);
  if (!parsed.success || !value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const language = languages.find((item) => item.code === parsed.data.languageCode);
  const level = levels.find((item) => item.code === parsed.data.levelCode);
  const authorId = parsed.data.author?.id ?? null;
  return {
    ...parsed.data,
    updatedAt: typeof row.updatedAt === "string" ? row.updatedAt : nowOffset(),
    languageId: typeof row.languageId === "number" ? row.languageId : (language?.id ?? 1),
    levelId: typeof row.levelId === "number" ? row.levelId : (level?.id ?? 1),
    categoryIds: numberList(
      row.categoryIds,
      parsed.data.categories.map((item) => item.id),
    ),
    topicIds: numberList(row.topicIds, []),
    authorId: typeof row.authorId === "number" ? row.authorId : authorId,
    coverAssetKey: typeof row.coverAssetKey === "string" ? row.coverAssetKey : null,
  };
}

function readStored(): LibraryBook[] | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return null;
    const revived = parsed.map(reviveBook).filter((book): book is LibraryBook => book !== null);
    if (revived.length === 0 && parsed.length > 0) return null;
    return revived;
  } catch {
    return null;
  }
}

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [books, setBooks] = useState<LibraryBook[]>(() =>
    librarySeed().map((book) => ({ ...book, coverUrl: book.coverUrl || demoCover(book.title) })),
  );
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stored = readStored();
    if (stored) setBooks(stored);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
    } catch {
      /* In-memory previews remain usable when storage is unavailable. */
    }
  }, [books, ready]);

  const api = useMemo<LibraryApi>(
    () => ({
      books,
      ready,
      setStatus(ids, status) {
        const stamp = nowOffset();
        setBooks((current) =>
          current.map((book) =>
            ids.includes(book.id) ? { ...book, status, updatedAt: stamp } : book,
          ),
        );
      },
      remove(ids) {
        setBooks((current) => current.filter((book) => !ids.includes(book.id)));
      },
      upsert(book) {
        setBooks((current) => [book, ...current.filter((item) => item.id !== book.id)]);
      },
    }),
    [books, ready],
  );

  return <LibraryContext.Provider value={api}>{children}</LibraryContext.Provider>;
}

export function useLibrary() {
  const value = useContext(LibraryContext);
  if (!value) throw new Error("useLibrary must be used inside LibraryProvider.");
  return value;
}
