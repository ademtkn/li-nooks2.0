import {
  type CoverDraft,
  type ExtraTopic,
  type StudioForm,
  emptyForm,
  normalizeAudio,
  normalizeQuiz,
} from "@/lib/book-form";
import type { BookStatus, Category } from "@linooks/contracts";

export type StudioStep = 1 | 2 | 3 | 4 | 5;

export type StudioPersisted = {
  step: StudioStep;
  form: StudioForm;
  savedAt: string | null;
};

export function draftKey(bookId?: number) {
  return bookId ? `ln_book_studio_draft:${bookId}` : "ln_book_studio_draft";
}

function isStep(value: unknown): value is StudioStep {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5;
}

function isStatus(value: unknown): value is BookStatus {
  return value === "draft" || value === "published" || value === "archived";
}

function isCover(value: unknown): value is CoverDraft {
  if (!value || typeof value !== "object") return false;
  const cover = value as CoverDraft;
  return (
    typeof cover.fileName === "string" &&
    typeof cover.assetKey === "string" &&
    typeof cover.queued === "boolean"
  );
}

type PageCore = {
  id: string;
  name: string;
  text: string;
  assetKey: string;
  queued: boolean;
  audio?: unknown;
};

function isPage(value: unknown): value is PageCore {
  if (!value || typeof value !== "object") return false;
  const page = value as PageCore;
  return (
    typeof page.id === "string" &&
    typeof page.name === "string" &&
    typeof page.text === "string" &&
    typeof page.assetKey === "string" &&
    typeof page.queued === "boolean"
  );
}

function isTopic(value: unknown): value is ExtraTopic {
  if (!value || typeof value !== "object") return false;
  const topic = value as ExtraTopic;
  return typeof topic.id === "number" && typeof topic.title === "string";
}

function isCategory(value: unknown): value is Category {
  if (!value || typeof value !== "object") return false;
  const category = value as Category;
  return typeof category.id === "number" && typeof category.title === "object";
}

function isForm(value: unknown): value is StudioForm {
  if (!value || typeof value !== "object") return false;
  const form = value as StudioForm;
  return (
    typeof form.title === "string" &&
    (form.languageId === null || typeof form.languageId === "number") &&
    (form.levelId === null || typeof form.levelId === "number") &&
    typeof form.ageRating === "string" &&
    Array.isArray(form.categoryIds) &&
    Array.isArray(form.topicIds) &&
    (form.authorId === null || typeof form.authorId === "number") &&
    typeof form.publisher === "string" &&
    typeof form.year === "string" &&
    !!form.description &&
    typeof form.description.ky === "string" &&
    typeof form.description.ru === "string" &&
    typeof form.description.en === "string" &&
    isStatus(form.status) &&
    (form.cover === null || isCover(form.cover)) &&
    Array.isArray(form.pages) &&
    Array.isArray(form.extraCategories) &&
    Array.isArray(form.extraTopics)
  );
}

export function readDraft(key: string): StudioPersisted | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<StudioPersisted>;
    if (!isStep(value.step) || !isForm(value.form)) return null;
    const base = emptyForm();
    return {
      step: value.step,
      savedAt: typeof value.savedAt === "string" ? value.savedAt : null,
      form: {
        ...base,
        ...value.form,
        description: { ...base.description, ...value.form.description },
        pages: value.form.pages.filter(isPage).map((page) => ({
          id: page.id,
          name: page.name,
          text: page.text,
          assetKey: page.assetKey,
          queued: page.queued,
          audio: normalizeAudio(page.audio),
        })),
        quiz: normalizeQuiz(value.form.quiz) ?? base.quiz,
        publishAt: typeof value.form.publishAt === "string" ? value.form.publishAt : "",
        extraCategories: value.form.extraCategories.filter(isCategory),
        extraTopics: value.form.extraTopics.filter(isTopic),
        categoryIds: value.form.categoryIds.filter((id) => typeof id === "number"),
        topicIds: value.form.topicIds.filter((id) => typeof id === "number"),
      },
    };
  } catch {
    return null;
  }
}

export function writeDraft(key: string, draft: StudioPersisted) {
  try {
    localStorage.setItem(key, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}
