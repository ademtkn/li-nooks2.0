"use client";

import { demoCover } from "@/lib/book-cover";
import {
  parseLibrarySnapshot,
  removeLibraryBooks,
  updateLibraryStatus,
  upsertLibraryBook,
} from "@/lib/library-state";
import type { LibraryBook } from "@/lib/library-types";
import { librarySeed } from "@/mocks/fixtures";
import type { BookStatus } from "@linooks/contracts";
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

function readStored(): LibraryBook[] | null {
  try {
    return parseLibrarySnapshot(localStorage.getItem(STORAGE_KEY));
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
        setBooks((current) => updateLibraryStatus(current, ids, status));
      },
      remove(ids) {
        setBooks((current) => removeLibraryBooks(current, ids));
      },
      upsert(book) {
        setBooks((current) => upsertLibraryBook(current, book));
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
