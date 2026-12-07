import { z } from "zod";
import { AuditStamp, Id, IsoDate, Locale, Pagination } from "./common";
import { BookStatus, HomeSectionType } from "./enums";

export const Level = z.object({
  id: Id,
  code: z.string().regex(/^L\d{1,2}$/),
  title: z.string(),
  minAge: z.number().int().min(2).max(16),
  maxAge: z.number().int().min(2).max(16),
});
export type Level = z.infer<typeof Level>;

export const LanguageRef = z.object({
  id: Id,
  code: Locale,
  name: z.string(),
});
export type LanguageRef = z.infer<typeof LanguageRef>;

export const Category = z.object({
  id: Id,
  title: z.record(Locale, z.string()),
  iconUrl: z.string().url().nullable(),
  order: z.number().int().default(0),
});
export type Category = z.infer<typeof Category>;

export const BookAuthor = z.object({ id: Id, name: z.string() });
export type BookAuthor = z.infer<typeof BookAuthor>;

/** Liste/görsel kartlarda kullanılan özet tip. */
export const BookSummary = z.object({
  id: Id,
  title: z.string(),
  coverUrl: z.string().url(),
  languageCode: Locale,
  levelCode: z.string(),
  ageRating: z.string(),
  readMinutes: z.number().int().min(0),
  pageCount: z.number().int().min(1),
  rating: z.number().min(0).max(5).default(0),
  hasAudio: z.boolean(),
  hasParentVoice: z.boolean(),
  hasQuiz: z.boolean(),
  status: BookStatus,
});
export type BookSummary = z.infer<typeof BookSummary>;

export const BookDetail = BookSummary.extend({
  description: z.record(Locale, z.string()).nullable(),
  author: BookAuthor.nullable(),
  publisher: z.string().nullable(),
  year: z.number().int().nullable(),
  categories: z.array(Category),
  topics: z.array(z.string()),
  quiz: z
    .object({ id: Id, questionCount: z.number().int().min(1).max(20) })
    .nullable(),
  seriesTitle: z.string().nullable(),
});
export type BookDetail = z.infer<typeof BookDetail>;

/** Vurgu (karaoke) işareti: kelime/cümle zaman aralığı. */
export const HighlightMark = z.object({
  startMs: z.number().int().min(0),
  endMs: z.number().int().min(0),
  text: z.string(),
});
export type HighlightMark = z.infer<typeof HighlightMark>;

/** Okuyucuya dönen tek sayfa (URL'ler imzalı/kısa ömürlü). */
export const BookPage = z.object({
  position: z.number().int().min(1),
  imageUrl: z.string().url(),
  audioUrl: z.string().url().nullable(),
  audioDurationMs: z.number().int().nullable(),
  highlightMarks: z.array(HighlightMark).nullable(),
  text: z.string().nullable(),
});
export type BookPage = z.infer<typeof BookPage>;

export const BookListQuery = Pagination.extend({
  language: Locale.optional(),
  level: z.string().optional(),
  categoryId: Id.optional(),
  q: z.string().max(120).optional(),
  section: z.enum(["popular", "new", "by_level"]).optional(),
});
export type BookListQuery = z.infer<typeof BookListQuery>;

export const SearchResult = z.object({
  books: z.array(BookSummary),
  categories: z.array(Category),
});
export type SearchResult = z.infer<typeof SearchResult>;

export const VideoItem = z.object({
  id: Id,
  title: z.string(),
  thumbnailUrl: z.string().url(),
  streamUrl: z.string().url(),
  durationSec: z.number().int().min(0),
  ageRating: z.string(),
});
export type VideoItem = z.infer<typeof VideoItem>;

export const HomeSection = z.object({
  id: Id,
  type: HomeSectionType,
  title: z.string(),
  order: z.number().int(),
  books: z.array(BookSummary),
});
export type HomeSection = z.infer<typeof HomeSection>;

export const HomePayload = z.object({
  greetingName: z.string(),
  continueReading: BookSummary.nullable().optional(),
  sections: z.array(HomeSection),
});
export type HomePayload = z.infer<typeof HomePayload>;

/** Admin: kitap oluşturma/güncelleme isteği (Book Studio). */
export const BookUpsertRequest = z.object({
  title: z.string().min(1).max(200),
  languageId: Id,
  levelId: Id,
  ageRating: z.string(),
  categoryIds: z.array(Id).max(10),
  topicIds: z.array(Id).max(20),
  authorId: Id.nullable(),
  publisher: z.string().max(200).nullable(),
  year: z.number().int().min(1900).max(2100).nullable(),
  description: z.record(Locale, z.string()).default({}),
  coverAssetKey: z.string().nullable(),
  seriesId: Id.nullable(),
  status: BookStatus.default("draft"),
});
export type BookUpsertRequest = z.infer<typeof BookUpsertRequest>;

export const WordEntry = z.object({
  id: Id,
  word: z.string(),
  definition: z.record(Locale, z.string()),
  imageUrl: z.string().url().nullable(),
  pronunciationUrl: z.string().url().nullable(),
  level: z.string().nullable(),
});
export type WordEntry = z.infer<typeof WordEntry>;

export const BookRevision = AuditStamp.extend({
  id: Id,
  bookId: Id,
  version: z.number().int(),
  note: z.string().nullable(),
});
export type BookRevision = z.infer<typeof BookRevision>;

export { IsoDate };
