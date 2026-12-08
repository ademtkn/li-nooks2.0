import type { BookDetail } from "@linooks/contracts";

/** BookDetail plus admin-only fields. Contracts stay unchanged. */
export type LibraryBook = BookDetail & {
  updatedAt: string;
  languageId: number;
  levelId: number;
  categoryIds: number[];
  topicIds: number[];
  authorId: number | null;
  coverAssetKey: string | null;
};
