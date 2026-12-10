import { demoCover } from "@/lib/book-cover";
import { nowOffset } from "@/lib/format";
import type { LibraryBook } from "@/lib/library-types";
import { languages, levels } from "@/mocks/fixtures";
import { BookDetail, type BookStatus } from "@linooks/contracts";

function numberList(value: unknown, fallback: number[]) {
  if (!Array.isArray(value) || !value.every((item) => typeof item === "number")) return fallback;
  return value;
}

export function reviveLibraryBook(value: unknown): LibraryBook | null {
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

export function parseLibrarySnapshot(raw: string | null): LibraryBook[] | null {
  try {
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return null;
    const revived = parsed
      .map(reviveLibraryBook)
      .filter((book): book is LibraryBook => book !== null);
    if (revived.length === 0 && parsed.length > 0) return null;
    return revived;
  } catch {
    return null;
  }
}

export function upsertLibraryBook(current: LibraryBook[], book: LibraryBook) {
  return [book, ...current.filter((item) => item.id !== book.id)];
}
export function updateLibraryStatus(
  current: LibraryBook[],
  ids: number[],
  status: BookStatus,
  stamp = nowOffset(),
) {
  return current.map((book) =>
    ids.includes(book.id) ? { ...book, status, updatedAt: stamp } : book,
  );
}
export function removeLibraryBooks(current: LibraryBook[], ids: number[]) {
  return current.filter((book) => !ids.includes(book.id));
}
