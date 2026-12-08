import { nowOffset } from "@/lib/format";
import type { LibraryBook } from "@/lib/library-types";
import { authors, categories, languages, levels, topics } from "@/mocks/fixtures";
import { BookDetail, type BookStatus, BookUpsertRequest, Category } from "@linooks/contracts";

export type StudioPage = {
  id: string;
  name: string;
  text: string;
  assetKey: string;
  queued: boolean;
};

export type CoverDraft = {
  fileName: string;
  assetKey: string;
  queued: boolean;
};

export type ExtraTopic = { id: number; title: string };

export type StudioForm = {
  title: string;
  languageId: number | null;
  levelId: number | null;
  ageRating: string;
  categoryIds: number[];
  topicIds: number[];
  authorId: number | null;
  publisher: string;
  year: string;
  description: { ky: string; ru: string; en: string };
  status: BookStatus;
  cover: CoverDraft | null;
  pages: StudioPage[];
  extraCategories: Category[];
  extraTopics: ExtraTopic[];
};

export function emptyForm(): StudioForm {
  return {
    title: "",
    languageId: null,
    levelId: null,
    ageRating: "",
    categoryIds: [],
    topicIds: [],
    authorId: null,
    publisher: "",
    year: "",
    description: { ky: "", ru: "", en: "" },
    status: "draft",
    cover: null,
    pages: [],
    extraCategories: [],
    extraTopics: [],
  };
}

const fieldMessage: Record<string, string> = {
  title: "Başlık 1–200 karakter olmalı.",
  languageId: "Dil seçin.",
  levelId: "Seviye seçin.",
  ageRating: "Yaş grubu gerekli.",
  categoryIds: "En fazla 10 kategori seçilebilir.",
  topicIds: "En fazla 20 konu seçilebilir.",
  authorId: "Yazar seçimi geçersiz.",
  publisher: "Yayınevi en fazla 200 karakter.",
  year: "Yıl 1900 ile 2100 arasında olmalı.",
  description: "Açıklama geçersiz.",
  coverAssetKey: "Kapak anahtarı geçersiz.",
  status: "Durum geçersiz.",
};

export function buildPayload(form: StudioForm) {
  const yearText = form.year.trim();
  const year = yearText === "" ? null : Number(yearText);
  return {
    title: form.title.trim(),
    languageId: form.languageId ?? 0,
    levelId: form.levelId ?? 0,
    ageRating: form.ageRating.trim(),
    categoryIds: form.categoryIds,
    topicIds: form.topicIds,
    authorId: form.authorId,
    publisher: form.publisher.trim() ? form.publisher.trim() : null,
    year,
    description: {
      ky: form.description.ky,
      ru: form.description.ru,
      en: form.description.en,
    },
    coverAssetKey: form.cover?.assetKey ?? null,
    seriesId: null,
    status: form.status,
  };
}

export function collectErrors(form: StudioForm) {
  const parsed = BookUpsertRequest.safeParse(buildPayload(form));
  const errors: Record<string, string> = {};
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!errors[key]) errors[key] = fieldMessage[key] ?? "Bu alan geçersiz.";
    }
  }
  if (!form.title.trim()) errors.title = "Başlık gerekli.";
  if (form.languageId == null) errors.languageId = "Dil seçin.";
  if (form.levelId == null) errors.levelId = "Seviye seçin.";
  if (!form.ageRating.trim()) errors.ageRating = "Yaş grubu gerekli.";
  return errors;
}

export function formFromBook(book: LibraryBook): StudioForm {
  const extraCategories = book.categories.filter(
    (item) => !categories.some((known) => known.id === item.id),
  );
  const extraTopics = book.topicIds
    .map((id, index) => ({ id, title: book.topics[index] ?? "" }))
    .filter((topic) => topic.title && !topics.some((known) => known.id === topic.id));
  return {
    title: book.title,
    languageId: book.languageId,
    levelId: book.levelId,
    ageRating: book.ageRating,
    categoryIds: book.categoryIds,
    topicIds: book.topicIds,
    authorId: book.authorId,
    publisher: book.publisher ?? "",
    year: book.year == null ? "" : String(book.year),
    description: {
      ky: book.description?.ky ?? "",
      ru: book.description?.ru ?? "",
      en: book.description?.en ?? "",
    },
    status: book.status,
    cover: book.coverAssetKey
      ? { fileName: "Kayıtlı kapak", assetKey: book.coverAssetKey, queued: false }
      : null,
    pages: [],
    extraCategories,
    extraTopics,
  };
}

export function toLibraryBook(
  form: StudioForm,
  id: number,
  previous: LibraryBook | null,
): LibraryBook | null {
  if (Object.keys(collectErrors(form)).length > 0) return null;
  const payload = BookUpsertRequest.parse(buildPayload(form));
  const language = languages.find((item) => item.id === payload.languageId);
  const level = levels.find((item) => item.id === payload.levelId);
  if (!language || !level) return null;
  const extraCategories = form.extraCategories.flatMap((item) => {
    const parsed = Category.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
  const allCategories = [...categories, ...extraCategories];
  const chosen = payload.categoryIds.flatMap((categoryId) => {
    const found = allCategories.find((item) => item.id === categoryId);
    return found ? [found] : [];
  });
  const allTopics = [...topics, ...form.extraTopics];
  const topicTitles = payload.topicIds.flatMap((topicId) => {
    const title = allTopics.find((item) => item.id === topicId)?.title;
    return title ? [title] : [];
  });
  const author =
    payload.authorId == null
      ? null
      : (authors.find((item) => item.id === payload.authorId) ?? previous?.author ?? null);
  const pageCount = form.pages.length > 0 ? form.pages.length : (previous?.pageCount ?? 1);
  const coverUrl = previous?.coverUrl ?? "https://cdn.li-nooks.kg/mock/covers/draft-cover.jpg";
  const detail = BookDetail.parse({
    id,
    title: payload.title,
    coverUrl,
    languageCode: language.code,
    levelCode: level.code,
    ageRating: payload.ageRating,
    readMinutes: previous?.readMinutes ?? Math.max(pageCount, 1),
    pageCount,
    rating: previous?.rating ?? 0,
    hasAudio: previous?.hasAudio ?? false,
    hasParentVoice: previous?.hasParentVoice ?? false,
    hasQuiz: previous?.hasQuiz ?? false,
    status: payload.status,
    description: payload.description,
    author,
    publisher: payload.publisher,
    year: payload.year,
    categories: chosen,
    topics: topicTitles,
    quiz: previous?.quiz ?? null,
    seriesTitle: previous?.seriesTitle ?? null,
  });
  return {
    ...detail,
    updatedAt: nowOffset(),
    languageId: payload.languageId,
    levelId: payload.levelId,
    categoryIds: payload.categoryIds,
    topicIds: payload.topicIds,
    authorId: payload.authorId,
    coverAssetKey: payload.coverAssetKey,
  };
}
