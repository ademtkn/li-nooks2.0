/**
 * API hazır olana kadar sahte veri. Tüm kişi, okul ve kitap adları uydurmadır
 * (docs/05: gerçek çocuk verisi asla fixture olmaz).
 */
import type {
  Assignment,
  BookSummary,
  ClassRoom,
  HomePayload,
  ListResponse,
  Locale,
  LoginResponse,
  SchoolStats,
  TeacherDashboardStats,
  UpgradeOptions,
} from "@linooks/contracts";
import { coverDataUri } from "./covers";

type Seed = [title: string, languageCode: Locale];

const catalog: Record<"3-5" | "6-8" | "9-11" | "12-14", Seed[]> = {
  "3-5": [
    ["The Little Cloud", "en"],
    ["Аппак булут", "ky"],
    ["Лесной оркестр", "ru"],
    ["My Red Shoes", "en"],
    ["Кичинекей үкү", "ky"],
  ],
  "6-8": [
    ["Кот и фонарик", "ru"],
    ["Moon Garden", "en"],
    ["Тоо гүлү", "ky"],
    ["The Kite Goes Home", "en"],
    ["Боз үйдөгү кеч", "ky"],
  ],
  "9-11": [
    ["The Map in the Attic", "en"],
    ["Ысык-Көлдүн сыры", "ky"],
    ["Старая мельница", "ru"],
    ["Robot Summer", "en"],
    ["Звёздный компас", "ru"],
  ],
  "12-14": [
    ["Ак шумкар", "ky"],
    ["Город без часов", "ru"],
    ["Letters to the Hills", "en"],
    ["Улуу сапар", "ky"],
    ["Silent Observatory", "en"],
  ],
};

export const mockBooks: BookSummary[] = Object.entries(catalog).flatMap(
  ([ageRating, seeds], group) =>
    seeds.map(([title, languageCode], index) => {
      const id = group * 10 + index + 1;
      return {
        id,
        title,
        coverUrl: coverDataUri(title, id),
        languageCode,
        levelCode: `L${group + 1}`,
        ageRating,
        readMinutes: 4 + group * 3 + index,
        pageCount: 12 + group * 8 + index,
        rating: 0,
        hasAudio: index % 2 === 0,
        hasParentVoice: index === 0,
        hasQuiz: index % 3 !== 2,
        status: "published" as const,
      };
    }),
);

const book = (index: number): BookSummary => {
  const found = mockBooks[index];
  if (!found) throw new Error(`mock book ${index} missing`);
  return found;
};

const list = <T>(data: T[]): ListResponse<T> => ({
  data,
  meta: { page: 1, perPage: 20, total: data.length, totalPages: 1 },
});

export const mockLogin = (username: string, role: "teacher" | "deputy" | "parent") =>
  ({
    accessToken: "mock-access-token",
    refreshToken: "mock-refresh-token",
    user: {
      id: "00000000-0000-4000-8000-000000000001",
      role,
      name: username,
      email: null,
      locale: "en",
    },
  }) satisfies LoginResponse;

export const mockHome = (titles: { popular: string; new: string }): HomePayload => ({
  greetingName: "Aida",
  continueReading: book(5),
  sections: [
    { id: 1, type: "popular", title: titles.popular, order: 1, books: mockBooks.slice(0, 5) },
    { id: 2, type: "new", title: titles.new, order: 2, books: mockBooks.slice(5, 10) },
  ],
});

export const mockClasses = list<ClassRoom>([
  {
    id: 1,
    name: "2 «А»",
    code: "LN2A",
    grade: "2",
    teacherId: 1,
    schoolId: 1,
    languageId: 1,
    kidCount: 24,
    status: "active",
  },
  {
    id: 2,
    name: "3 «Б»",
    code: "LN3B",
    grade: "3",
    teacherId: 1,
    schoolId: 1,
    languageId: 2,
    kidCount: 21,
    status: "active",
  },
]);

export const mockAssignments = list<Assignment>([
  {
    id: 1,
    title: "Moon Garden",
    book: book(6),
    classId: 1,
    kidIds: null,
    quizRequired: true,
    dueDate: "2026-12-14T12:00:00+06:00",
    assignedByName: "Demo Teacher",
    createdAt: "2026-12-01T09:00:00+06:00",
    status: "in_progress",
    progress: { completed: 11, total: 24 },
  },
  {
    id: 2,
    title: "Тоо гүлү",
    book: book(7),
    classId: 2,
    kidIds: null,
    quizRequired: false,
    dueDate: "2026-12-04T12:00:00+06:00",
    assignedByName: "Demo Teacher",
    createdAt: "2026-11-27T09:00:00+06:00",
    status: "overdue",
    progress: { completed: 15, total: 21 },
  },
]);

export const mockTeacherStats: TeacherDashboardStats = {
  totals: { booksRead: 128, listenMinutes: 940, pagesRead: 2310, quizzesTaken: 76, activeKids: 38 },
  recentReaders: [
    {
      kidId: 1,
      kidName: "Aida",
      bookTitle: "Moon Garden",
      lastPage: 9,
      at: "2026-12-07T10:20:00+06:00",
    },
    {
      kidId: 2,
      kidName: "Emir",
      bookTitle: "Тоо гүлү",
      lastPage: 14,
      at: "2026-12-07T09:45:00+06:00",
    },
    {
      kidId: 3,
      kidName: "Nuri",
      bookTitle: "Кот и фонарик",
      lastPage: 6,
      at: "2026-12-06T15:05:00+06:00",
    },
  ],
  daily: [],
};

export const mockSchoolStats: SchoolStats = {
  schoolId: 1,
  totalKids: 45,
  totalTeachers: 3,
  booksRead: 128,
  listenMinutes: 940,
  pagesRead: 2310,
  quizzesTaken: 76,
  classes: [
    {
      classId: 1,
      className: "2 «А»",
      kidCount: 24,
      booksRead: 71,
      listenMinutes: 520,
      pagesRead: 1240,
      quizzesTaken: 43,
      avgQuizScore: 82,
    },
    {
      classId: 2,
      className: "3 «Б»",
      kidCount: 21,
      booksRead: 57,
      listenMinutes: 420,
      pagesRead: 1070,
      quizzesTaken: 33,
      avgQuizScore: 78,
    },
  ],
};

/**
 * `price` sözleşmede zorunlu pozitif sayı; gerçek fiyat kararlaştırılmadığı için
 * 1 yer tutucudur ve arayüzde GÖSTERİLMEZ (docs/05: fiyat insan sahibine sorulur).
 */
export const mockUpgradeOptions = (name: {
  free: string;
  individual: string;
  class: string;
  school: string;
  features: Record<"free" | "individual" | "class" | "school", string[]>;
}): UpgradeOptions => {
  const plan = (id: number, tier: "free" | "individual" | "class" | "school") => ({
    id,
    tier,
    name: name[tier],
    price: 1,
    currency: "KGS" as const,
    durationDays: 30,
    features: name.features[tier],
  });
  return {
    currentPlan: plan(1, "free"),
    availablePlans: [plan(2, "individual"), plan(3, "class"), plan(4, "school")],
    trialAvailable: false,
    trialDays: 0,
  };
};
