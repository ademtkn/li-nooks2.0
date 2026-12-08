import { demoCover } from "@/lib/book-cover";
import { nowOffset } from "@/lib/format";
import type { LibraryBook } from "@/lib/library-types";
import { authors, categories, languages, levels, topics } from "@/mocks/fixtures";
import {
  BookDetail,
  type BookStatus,
  BookUpsertRequest,
  Category,
  type QuestionType,
  QuizUpsertRequest,
} from "@linooks/contracts";

export const QUIZ_QUESTION_MAX = 20;

export type PageAudio = {
  fileName: string;
  assetKey: string;
  queued: boolean;
  durationLabel: string;
  source: "upload" | "tts";
  ttsStatus: "idle" | "queued" | "ready";
};

export type StudioPage = {
  id: string;
  name: string;
  text: string;
  assetKey: string;
  queued: boolean;
  audio: PageAudio | null;
};

export type StudioChoice = { id: string; text: string; isCorrect: boolean };

export type StudioQuestion = {
  id: string;
  type: QuestionType;
  text: string;
  choices: StudioChoice[];
};

export type StudioQuiz = {
  title: string;
  points: string;
  passingScore: string;
  questions: StudioQuestion[];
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
  quiz: StudioQuiz;
  publishAt: string;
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
    quiz: emptyQuiz(),
    publishAt: "",
    extraCategories: [],
    extraTopics: [],
  };
}

export function emptyQuiz(): StudioQuiz {
  return { title: "", points: "10", passingScore: "60", questions: [] };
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
    quiz: emptyQuiz(),
    publishAt: "",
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
  if (Object.keys(collectQuizErrors(form.quiz, id)).length > 0) return null;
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
  const coverUrl = previous?.coverUrl || demoCover(payload.title);
  const hasAudio =
    form.pages.length === 0 ? (previous?.hasAudio ?? false) : form.pages.some(pageHasReadyAudio);
  const questionCount = form.quiz.questions.length;
  const hasQuiz = questionCount > 0 ? true : (previous?.hasQuiz ?? false);
  const quiz =
    questionCount > 0 ? { id: previous?.quiz?.id ?? id, questionCount } : (previous?.quiz ?? null);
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
    hasAudio,
    hasParentVoice: previous?.hasParentVoice ?? false,
    hasQuiz,
    status: payload.status,
    description: payload.description,
    author,
    publisher: payload.publisher,
    year: payload.year,
    categories: chosen,
    topics: topicTitles,
    quiz,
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

function pageHasReadyAudio(page: StudioPage) {
  const audio = page.audio;
  if (!audio) return false;
  if (audio.source === "tts") return audio.ttsStatus === "ready";
  return true;
}

export function createQuestion(type: QuestionType): StudioQuestion {
  const id = `q-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  if (type === "true_false") {
    return {
      id,
      type,
      text: "",
      choices: [
        { id: `${id}-t`, text: "Doğru", isCorrect: true },
        { id: `${id}-f`, text: "Yanlış", isCorrect: false },
      ],
    };
  }
  return {
    id,
    type: "multiple_choice",
    text: "",
    choices: [0, 1, 2, 3].map((index) => ({
      id: `${id}-c${index}`,
      text: "",
      isCorrect: index === 0,
    })),
  };
}

function parseIntField(value: string) {
  const text = value.trim();
  if (!/^\d+$/.test(text)) return null;
  const number = Number(text);
  if (!Number.isSafeInteger(number)) return null;
  return number;
}

function quizIssueKey(path: PropertyKey[]) {
  const head = path[0];
  if (head === "title" || head === "points" || head === "passingScore") return String(head);
  if (head !== "questions") return "quiz";
  if (typeof path[1] !== "number") return "questions";
  const index = path[1];
  if (path[2] === "text") return `q-${index}-text`;
  if (path[2] === "choices" && typeof path[3] === "number") return `q-${index}-c-${path[3]}`;
  if (path[2] === "choices") return `q-${index}-choices`;
  return `q-${index}`;
}

function quizMessage(key: string) {
  if (key === "title") return "Quiz başlığı 1–120 karakter olmalı.";
  if (key === "points") return "Puan 0 veya daha büyük bir tam sayı olmalı.";
  if (key === "passingScore") return "Geçme notu 0–100 arasında bir tam sayı olmalı.";
  if (key === "questions") return "En az 1, en fazla 20 soru olmalı.";
  if (key.endsWith("-text")) return "Soru 1–500 karakter olmalı.";
  if (key.includes("-c-")) return "Şık 1–300 karakter olmalı.";
  if (key.endsWith("-choices")) return "Her soruda 2–4 şık olmalı.";
  if (key.endsWith("-correct")) return "Tam bir doğru cevap işaretleyin.";
  return "Quiz alanı geçersiz.";
}

export function collectQuizErrors(quiz: StudioQuiz, bookId: number) {
  if (quiz.questions.length === 0) return {};
  const errors: Record<string, string> = {};
  const points = parseIntField(quiz.points);
  const passing = parseIntField(quiz.passingScore);
  if (points == null) errors.points = quizMessage("points");
  if (passing == null || passing > 100) errors.passingScore = quizMessage("passingScore");
  if (quiz.questions.length > QUIZ_QUESTION_MAX) {
    errors.questions = "En fazla 20 soru eklenebilir.";
  }
  quiz.questions.forEach((question, index) => {
    const correct = question.choices.filter((choice) => choice.isCorrect).length;
    if (correct !== 1) errors[`q-${index}-correct`] = quizMessage("q-correct");
  });
  const parsed = QuizUpsertRequest.safeParse({
    bookId: bookId > 0 ? bookId : 1,
    title: quiz.title.trim(),
    points: points ?? 0,
    passingScore: passing != null && passing <= 100 ? passing : 0,
    questions: quiz.questions.map((question) => ({
      type: question.type,
      text: question.text.trim(),
      imageUrl: null,
      choices: question.choices.map((choice) => ({
        text: choice.text.trim(),
        isCorrect: choice.isCorrect,
      })),
    })),
  });
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const key = quizIssueKey(issue.path);
      if (!errors[key]) errors[key] = quizMessage(key);
    }
  }
  return errors;
}

function isAudio(value: unknown): value is PageAudio {
  if (!value || typeof value !== "object") return false;
  const audio = value as PageAudio;
  return (
    typeof audio.fileName === "string" &&
    typeof audio.assetKey === "string" &&
    typeof audio.queued === "boolean" &&
    typeof audio.durationLabel === "string" &&
    (audio.source === "upload" || audio.source === "tts") &&
    (audio.ttsStatus === "idle" || audio.ttsStatus === "queued" || audio.ttsStatus === "ready")
  );
}

/** Draft reload must not leave a TTS job spinning. The user can generate again. */
export function normalizeAudio(value: unknown): PageAudio | null {
  if (!isAudio(value)) return null;
  if (value.source === "tts" && value.ttsStatus === "queued") {
    return { ...value, ttsStatus: "idle" };
  }
  return value;
}

function isChoice(value: unknown): value is StudioChoice {
  if (!value || typeof value !== "object") return false;
  const choice = value as StudioChoice;
  return (
    typeof choice.id === "string" &&
    typeof choice.text === "string" &&
    typeof choice.isCorrect === "boolean"
  );
}

function isQuestion(value: unknown): value is StudioQuestion {
  if (!value || typeof value !== "object") return false;
  const question = value as StudioQuestion;
  return (
    typeof question.id === "string" &&
    (question.type === "multiple_choice" || question.type === "true_false") &&
    typeof question.text === "string" &&
    Array.isArray(question.choices) &&
    question.choices.every(isChoice)
  );
}

export function normalizeQuiz(value: unknown): StudioQuiz | null {
  if (!value || typeof value !== "object") return null;
  const quiz = value as Partial<StudioQuiz>;
  if (typeof quiz.title !== "string") return null;
  if (typeof quiz.points !== "string") return null;
  if (typeof quiz.passingScore !== "string") return null;
  if (!Array.isArray(quiz.questions)) return null;
  return {
    title: quiz.title,
    points: quiz.points,
    passingScore: quiz.passingScore,
    questions: quiz.questions.filter(isQuestion).slice(0, QUIZ_QUESTION_MAX),
  };
}
