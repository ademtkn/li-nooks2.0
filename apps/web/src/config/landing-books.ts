import { mockBooks } from "@/mocks/data";
import type { BookSummary } from "@linooks/contracts";

/** Public marketing cover snapshots from the existing homepage; reader data stays synthetic. */
export type LandingBook = Pick<
  BookSummary,
  "id" | "title" | "coverUrl" | "languageCode" | "ageRating"
>;

const referenceCovers: Partial<
  Record<number, Pick<BookSummary, "title" | "coverUrl" | "languageCode">>
> = {
  "1": {
    title: "The Turnip",
    coverUrl: "/home/covers/reference-1.webp",
    languageCode: "en",
  },
  "2": {
    title: "Achoo!",
    coverUrl: "/home/covers/reference-2.webp",
    languageCode: "en",
  },
  "3": {
    title: "DOING MY CHORES",
    coverUrl: "/home/covers/reference-3.webp",
    languageCode: "en",
  },
  "4": {
    title: "The Cat’s House",
    coverUrl: "/home/covers/reference-4.webp",
    languageCode: "en",
  },
  "5": {
    title: "A Special Flower",
    coverUrl: "/home/covers/reference-5.webp",
    languageCode: "en",
  },
  "11": {
    title: "Тигрёнок",
    coverUrl: "/home/covers/reference-11.webp",
    languageCode: "ru",
  },
  "12": {
    title: "Менин досторум",
    coverUrl: "/home/covers/reference-12.webp",
    languageCode: "ky",
  },
};

export const landingBooks: LandingBook[] = mockBooks.map(
  ({ id, title, coverUrl, languageCode, ageRating }) => ({
    id,
    title,
    coverUrl,
    languageCode,
    ageRating,
    ...referenceCovers[id],
  }),
);
