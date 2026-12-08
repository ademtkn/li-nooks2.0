import type { LibraryBook } from "@/lib/library-types";
import {
  AdminDashboardStats,
  AppVersion,
  BookAuthor,
  BookDetail,
  BookRevision,
  Category,
  ClassRoom,
  CoinSetting,
  Coupon,
  HomeSection,
  InvoiceSummary,
  LanguageRef,
  Level,
  Message,
  Plan,
  ReportResult,
  School,
  StoreItem,
  Subscription,
  TeacherProfile,
} from "@linooks/contracts";
import { freeAvatarFiles, paidAvatarFiles } from "@linooks/ui";

/** Synthetic catalog. No real child or school records. */

export const languages = [
  LanguageRef.parse({ id: 1, code: "ky", name: "Кыргызча" }),
  LanguageRef.parse({ id: 2, code: "ru", name: "Русский" }),
  LanguageRef.parse({ id: 3, code: "en", name: "English" }),
];

export const levels = [
  Level.parse({ id: 1, code: "L1", title: "L1 · 3–5", minAge: 3, maxAge: 5 }),
  Level.parse({ id: 2, code: "L2", title: "L2 · 6–8", minAge: 6, maxAge: 8 }),
  Level.parse({ id: 3, code: "L3", title: "L3 · 9–11", minAge: 9, maxAge: 11 }),
  Level.parse({ id: 4, code: "L4", title: "L4 · 12–14", minAge: 12, maxAge: 14 }),
  Level.parse({ id: 5, code: "L5", title: "L5 · 4–6", minAge: 4, maxAge: 6 }),
  Level.parse({ id: 6, code: "L6", title: "L6 · 5–7", minAge: 5, maxAge: 7 }),
  Level.parse({ id: 7, code: "L7", title: "L7 · 7–9", minAge: 7, maxAge: 9 }),
  Level.parse({ id: 8, code: "L8", title: "L8 · 8–10", minAge: 8, maxAge: 10 }),
  Level.parse({ id: 9, code: "L9", title: "L9 · 10–12", minAge: 10, maxAge: 12 }),
  Level.parse({ id: 10, code: "L10", title: "L10 · 11–13", minAge: 11, maxAge: 13 }),
  Level.parse({ id: 11, code: "L11", title: "L11 · 13–15", minAge: 13, maxAge: 15 }),
  Level.parse({ id: 12, code: "L12", title: "L12 · 14–16", minAge: 14, maxAge: 16 }),
];

export const categories = [
  Category.parse({
    id: 1,
    title: { ky: "Жомоктор", ru: "Сказки", en: "Tales" },
    iconUrl: null,
    order: 1,
  }),
  Category.parse({
    id: 2,
    title: { ky: "Жаныбарлар", ru: "Животные", en: "Animals" },
    iconUrl: null,
    order: 2,
  }),
  Category.parse({
    id: 3,
    title: { ky: "Мектеп", ru: "Школа", en: "School" },
    iconUrl: null,
    order: 3,
  }),
];

export const authors = [
  BookAuthor.parse({ id: 1, name: "Айзада Мырза" }),
  BookAuthor.parse({ id: 2, name: "Нурали Бек" }),
  BookAuthor.parse({ id: 3, name: "Elena Marsh" }),
];

export type PublisherRow = { id: number; name: string; bookCount: number };
export type TopicRow = { id: number; title: string; bookCount: number };

export const publishers: PublisherRow[] = [
  { id: 1, name: "Li-Nooks Press", bookCount: 2 },
  { id: 2, name: "Ош Басма", bookCount: 2 },
];

export const topics: TopicRow[] = [
  { id: 1, title: "табият", bookCount: 2 },
  { id: 2, title: "достук", bookCount: 1 },
  { id: 3, title: "мектеп", bookCount: 1 },
];

const tales = categories[0];
const animals = categories[1];
const schoolCat = categories[2];
const aizada = authors[0];
const nurali = authors[1];
const elena = authors[2];

if (!tales || !animals || !schoolCat || !aizada || !nurali || !elena) {
  throw new Error("Mock catalog is incomplete.");
}

export const books = [
  BookDetail.parse({
    id: 1,
    title: "Тоо гүлү",
    coverUrl: "https://cdn.li-nooks.kg/mock/covers/too-gulu.jpg",
    languageCode: "ky",
    levelCode: "L1",
    ageRating: "3-5",
    readMinutes: 8,
    pageCount: 12,
    rating: 4.6,
    hasAudio: true,
    hasParentVoice: false,
    hasQuiz: true,
    status: "published",
    description: {
      ky: "Тоодогу кичинекей гүл жөнүндө жомок.",
      ru: "Сказка о маленьком горном цветке.",
      en: "A short tale about a mountain flower.",
    },
    author: aizada,
    publisher: "Li-Nooks Press",
    year: 2024,
    categories: [tales],
    topics: ["табият"],
    quiz: { id: 11, questionCount: 4 },
    seriesTitle: "Тоо",
  }),
  BookDetail.parse({
    id: 2,
    title: "Ночной поезд",
    coverUrl: "https://cdn.li-nooks.kg/mock/covers/night-train.jpg",
    languageCode: "ru",
    levelCode: "L2",
    ageRating: "6-8",
    readMinutes: 11,
    pageCount: 16,
    rating: 4.2,
    hasAudio: true,
    hasParentVoice: true,
    hasQuiz: true,
    status: "published",
    description: {
      ky: "Түнкү поезд менен саякат.",
      ru: "Путешествие на ночном поезде.",
      en: "A journey on a night train.",
    },
    author: nurali,
    publisher: "Ош Басма",
    year: 2023,
    categories: [tales],
    topics: ["достук"],
    quiz: { id: 12, questionCount: 5 },
    seriesTitle: null,
  }),
  BookDetail.parse({
    id: 3,
    title: "The Paper Boat",
    coverUrl: "https://cdn.li-nooks.kg/mock/covers/paper-boat.jpg",
    languageCode: "en",
    levelCode: "L3",
    ageRating: "9-11",
    readMinutes: 14,
    pageCount: 20,
    rating: 0,
    hasAudio: false,
    hasParentVoice: false,
    hasQuiz: false,
    status: "draft",
    description: {
      ky: "Кагаз кеме жөнүндө англисче жомок.",
      ru: "История о бумажном кораблике.",
      en: "A draft story about a paper boat.",
    },
    author: elena,
    publisher: "Li-Nooks Press",
    year: 2026,
    categories: [schoolCat],
    topics: ["мектеп"],
    quiz: null,
    seriesTitle: null,
  }),
  BookDetail.parse({
    id: 4,
    title: "Каркыра",
    coverUrl: "https://cdn.li-nooks.kg/mock/covers/karkyra.jpg",
    languageCode: "ky",
    levelCode: "L4",
    ageRating: "12-14",
    readMinutes: 18,
    pageCount: 24,
    rating: 4.8,
    hasAudio: false,
    hasParentVoice: false,
    hasQuiz: false,
    status: "archived",
    description: {
      ky: "Архивдеги узун жомок.",
      ru: "Длинная сказка в архиве.",
      en: "An archived longer tale.",
    },
    author: aizada,
    publisher: "Ош Басма",
    year: 2021,
    categories: [animals],
    topics: ["табият"],
    quiz: null,
    seriesTitle: null,
  }),
  BookDetail.parse({
    id: 5,
    title: "Сары чымчык",
    coverUrl: "https://cdn.li-nooks.kg/mock/covers/sary-chymchyk.jpg",
    languageCode: "ky",
    levelCode: "L6",
    ageRating: "5-7",
    readMinutes: 9,
    pageCount: 10,
    rating: 0,
    hasAudio: false,
    hasParentVoice: false,
    hasQuiz: false,
    status: "draft",
    description: {
      ky: "Сары чымчык тууралуу кыска жомок.",
      ru: "Короткая сказка о жёлтой птичке.",
      en: "A short draft about a yellow bird.",
    },
    author: aizada,
    publisher: "Li-Nooks Press",
    year: 2025,
    categories: [animals],
    topics: ["табият"],
    quiz: null,
    seriesTitle: null,
  }),
  BookDetail.parse({
    id: 6,
    title: "River Map",
    coverUrl: "https://cdn.li-nooks.kg/mock/covers/river-map.jpg",
    languageCode: "en",
    levelCode: "L8",
    ageRating: "8-10",
    readMinutes: 12,
    pageCount: 18,
    rating: 4.1,
    hasAudio: true,
    hasParentVoice: false,
    hasQuiz: false,
    status: "published",
    description: {
      ky: "Дарыянын картасы боюнча окуу.",
      ru: "Чтение по карте реки.",
      en: "A published reader about a river map.",
    },
    author: elena,
    publisher: "Li-Nooks Press",
    year: 2026,
    categories: [schoolCat],
    topics: ["мектеп"],
    quiz: null,
    seriesTitle: null,
  }),
  BookDetail.parse({
    id: 7,
    title: "Снежный барс",
    coverUrl: "https://cdn.li-nooks.kg/mock/covers/snow-leopard.jpg",
    languageCode: "ru",
    levelCode: "L12",
    ageRating: "14-16",
    readMinutes: 16,
    pageCount: 22,
    rating: 4.4,
    hasAudio: false,
    hasParentVoice: false,
    hasQuiz: false,
    status: "archived",
    description: {
      ky: "Архивдеги илбирс жомогу.",
      ru: "Архивная сказка о снежном барсе.",
      en: "An archived tale about a snow leopard.",
    },
    author: nurali,
    publisher: "Ош Басма",
    year: 2022,
    categories: [animals],
    topics: ["табият"],
    quiz: null,
    seriesTitle: null,
  }),
];

const bookAdmin: Record<
  number,
  Pick<
    LibraryBook,
    "updatedAt" | "languageId" | "levelId" | "categoryIds" | "topicIds" | "authorId"
  >
> = {
  1: {
    updatedAt: "2026-11-02T10:00:00+06:00",
    languageId: 1,
    levelId: 1,
    categoryIds: [1],
    topicIds: [1],
    authorId: 1,
  },
  2: {
    updatedAt: "2026-10-12T08:20:00+06:00",
    languageId: 2,
    levelId: 2,
    categoryIds: [1],
    topicIds: [2],
    authorId: 2,
  },
  3: {
    updatedAt: "2026-12-01T14:15:00+06:00",
    languageId: 3,
    levelId: 3,
    categoryIds: [3],
    topicIds: [3],
    authorId: 3,
  },
  4: {
    updatedAt: "2026-09-04T16:40:00+06:00",
    languageId: 1,
    levelId: 4,
    categoryIds: [2],
    topicIds: [1],
    authorId: 1,
  },
  5: {
    updatedAt: "2026-12-06T11:05:00+06:00",
    languageId: 1,
    levelId: 6,
    categoryIds: [2],
    topicIds: [1],
    authorId: 1,
  },
  6: {
    updatedAt: "2026-12-07T09:10:00+06:00",
    languageId: 3,
    levelId: 8,
    categoryIds: [3],
    topicIds: [3],
    authorId: 3,
  },
  7: {
    updatedAt: "2026-08-19T13:25:00+06:00",
    languageId: 2,
    levelId: 12,
    categoryIds: [2],
    topicIds: [1],
    authorId: 2,
  },
};

export function librarySeed(): LibraryBook[] {
  return books.map((book) => {
    const meta = bookAdmin[book.id];
    if (!meta) throw new Error(`Missing admin meta for book ${book.id}`);
    return { ...book, ...meta, coverAssetKey: null };
  });
}

/** Synthetic coin prices. docs/12 names the files and does not set a price. */
const paidPriceByFile: Record<(typeof paidAvatarFiles)[number], number> = {
  "Bee.png": 80,
  "Cat.png": 80,
  "Deer.png": 100,
  "Eagle.png": 120,
  "Hawk.png": 120,
  "Horse.png": 140,
  "Kurt.png": 160,
  "Lion.png": 180,
  "Robot.png": 200,
  "Snow leopard.png": 220,
  "Stork.png": 140,
  "Turtle.png": 120,
  "linooks.png": 240,
};

export type StoreCatalogRow = {
  item: StoreItem;
  set: "free" | "paid";
  file: string;
};

export const storeCatalog: StoreCatalogRow[] = [
  ...freeAvatarFiles.map((file, index) => ({
    set: "free" as const,
    file,
    item: StoreItem.parse({
      id: index + 1,
      kind: "avatar",
      name: file.replace(/\.png$/i, ""),
      imageUrl: `https://cdn.li-nooks.kg/mock/avatars/free/${file}`,
      price: 0,
      owned: false,
      equipped: false,
    }),
  })),
  ...paidAvatarFiles.map((file, index) => ({
    set: "paid" as const,
    file,
    item: StoreItem.parse({
      id: freeAvatarFiles.length + index + 1,
      kind: "avatar",
      name: file.replace(/\.png$/i, ""),
      imageUrl: `https://cdn.li-nooks.kg/mock/avatars/paid/${encodeURIComponent(file)}`,
      price: paidPriceByFile[file],
      owned: false,
      equipped: false,
    }),
  })),
];

export const revisions = [
  BookRevision.parse({
    id: 1,
    bookId: 1,
    version: 3,
    note: "Kapak yenilendi",
    createdAt: "2026-11-02T10:00:00+06:00",
    updatedAt: "2026-11-02T10:00:00+06:00",
  }),
  BookRevision.parse({
    id: 2,
    bookId: 1,
    version: 2,
    note: "Ses eklendi",
    createdAt: "2026-10-18T09:30:00+06:00",
    updatedAt: "2026-10-18T09:30:00+06:00",
  }),
  BookRevision.parse({
    id: 3,
    bookId: 3,
    version: 1,
    note: "Taslak açıldı",
    createdAt: "2026-12-01T14:15:00+06:00",
    updatedAt: "2026-12-01T14:15:00+06:00",
  }),
];

export const schools = [
  School.parse({
    id: 1,
    name: "Бишкек Нуру мектеби",
    country: "KG",
    logoUrl: null,
    locales: ["ky", "ru"],
    status: "active",
    subscriptionExpiresAt: "2027-05-31T23:59:59+06:00",
  }),
  School.parse({
    id: 2,
    name: "Ош Достук мектеби",
    country: "KG",
    logoUrl: null,
    locales: ["ky"],
    status: "active",
    subscriptionExpiresAt: "2026-12-31T23:59:59+06:00",
  }),
];

export const classes = [
  ClassRoom.parse({
    id: 1,
    name: "1-А",
    code: "NURU1A",
    grade: "1",
    teacherId: 1,
    schoolId: 1,
    languageId: 1,
    kidCount: 18,
    status: "active",
  }),
  ClassRoom.parse({
    id: 2,
    name: "3-Б",
    code: "NURU3B",
    grade: "3",
    teacherId: 1,
    schoolId: 1,
    languageId: 2,
    kidCount: 16,
    status: "active",
  }),
  ClassRoom.parse({
    id: 3,
    name: "2-А",
    code: "DOST2A",
    grade: "2",
    teacherId: 2,
    schoolId: 2,
    languageId: 1,
    kidCount: 14,
    status: "active",
  }),
];

export const teachers = [
  TeacherProfile.parse({
    id: 1,
    name: "Жылдыз Каныбек",
    email: "jyldyz@example.com",
    phone: null,
    schoolId: 1,
    status: "active",
  }),
  TeacherProfile.parse({
    id: 2,
    name: "Бектур Асанов",
    email: "bektur@example.com",
    phone: null,
    schoolId: 2,
    status: "active",
  }),
];

export const plans = [
  Plan.parse({
    id: 1,
    name: "Aile",
    tier: "individual",
    price: 490,
    currency: "KGS",
    durationDays: 30,
    features: ["1 çocuk", "Tüm kitaplar"],
  }),
  Plan.parse({
    id: 2,
    name: "Sınıf",
    tier: "class",
    price: 2400,
    currency: "KGS",
    durationDays: 30,
    features: ["30 öğrenci", "Öğretmen paneli"],
  }),
  Plan.parse({
    id: 3,
    name: "Okul",
    tier: "school",
    price: 18000,
    currency: "KGS",
    durationDays: 365,
    features: ["Sınırsız sınıf", "Kurum raporu"],
  }),
];

const classPlan = plans[1];
const schoolPlan = plans[2];
if (!classPlan || !schoolPlan) throw new Error("Mock plans are incomplete.");

export const subscriptions = [
  Subscription.parse({
    id: 1,
    plan: schoolPlan,
    tier: "school",
    status: "active",
    startedAt: "2026-06-01T00:00:00+06:00",
    expiresAt: "2027-05-31T23:59:59+06:00",
    autoRenew: false,
    source: "manual",
    seatsUsed: 34,
    seatsMax: 200,
  }),
  Subscription.parse({
    id: 2,
    plan: classPlan,
    tier: "class",
    status: "active",
    startedAt: "2026-09-01T00:00:00+06:00",
    expiresAt: "2026-12-31T23:59:59+06:00",
    autoRenew: false,
    source: "manual",
    seatsUsed: 14,
    seatsMax: 30,
  }),
];

export const subscriptionBySchoolId: Record<number, Subscription | null> = {
  1: subscriptions[0] ?? null,
  2: subscriptions[1] ?? null,
};

export const invoices = [
  InvoiceSummary.parse({
    id: 1,
    amount: 18000,
    currency: "KGS",
    status: "paid",
    issuedAt: "2026-06-01T09:00:00+06:00",
    downloadUrl: null,
  }),
  InvoiceSummary.parse({
    id: 2,
    amount: 2400,
    currency: "KGS",
    status: "open",
    issuedAt: "2026-12-01T09:00:00+06:00",
    downloadUrl: null,
  }),
];

export const coupons = [
  Coupon.parse({
    id: 1,
    code: "NURU2026",
    planId: 3,
    discountPercent: 15,
    validUntil: "2027-01-31T23:59:59+06:00",
    maxRedemptions: 50,
    redemptions: 4,
  }),
  Coupon.parse({
    id: 2,
    code: "CLASS100",
    planId: 2,
    discountPercent: 100,
    validUntil: null,
    maxRedemptions: 10,
    redemptions: 0,
  }),
];

export const coinSettings = [
  CoinSetting.parse({ id: 1, action: "quiz_pass", amount: 10, description: "Quiz geçildi" }),
  CoinSetting.parse({ id: 2, action: "book_finish", amount: 5, description: "Kitap bitti" }),
  CoinSetting.parse({ id: 3, action: "daily_read", amount: 2, description: "Günlük okuma" }),
];

export const appVersions = [
  AppVersion.parse({
    id: 1,
    platform: "ios",
    minVersion: "1.0.0",
    latestVersion: "1.2.0",
    forceUpdate: false,
    updateMessage: null,
  }),
  AppVersion.parse({
    id: 2,
    platform: "android",
    minVersion: "1.0.0",
    latestVersion: "1.2.1",
    forceUpdate: false,
    updateMessage: "Жаңы окуялар кошулду.",
  }),
];

export const homeSections = [
  HomeSection.parse({
    id: 1,
    type: "popular",
    title: "Көп окулган",
    order: 1,
    books: [books[0], books[1]].filter((book) => book !== undefined),
  }),
  HomeSection.parse({
    id: 2,
    type: "new",
    title: "Жаңылар",
    order: 2,
    books: [books[2]].filter((book) => book !== undefined),
  }),
  HomeSection.parse({
    id: 3,
    type: "by_level",
    title: "Деңгээл боюнча",
    order: 3,
    books: books,
  }),
];

export const messages = [
  Message.parse({
    id: 1,
    senderKind: "admin",
    senderName: "Demo Admin",
    subject: "Жаңы окуу жылы",
    body: "Мугалимдерге mock сынак билдирүүсү.",
    sentAt: "2026-11-20T11:00:00+06:00",
    readAt: "2026-11-20T12:00:00+06:00",
  }),
  Message.parse({
    id: 2,
    senderKind: "system",
    senderName: "Li-Nooks",
    subject: "Uygulama sürümü",
    body: "Android 1.2.1 yayında. Bu kayıt sentetiktir.",
    sentAt: "2026-12-02T08:30:00+06:00",
    readAt: null,
  }),
];

export const report = ReportResult.parse({
  title: "Okuma özeti",
  period: { from: "2026-11-01", to: "2026-11-30" },
  rows: [
    { label: "2026-11-03", values: { books_read: 12, pages_read: 180, active_kids: 20 } },
    { label: "2026-11-10", values: { books_read: 18, pages_read: 240, active_kids: 26 } },
    { label: "2026-11-17", values: { books_read: 15, pages_read: 210, active_kids: 22 } },
  ],
  totals: { books_read: 45, pages_read: 630, active_kids: 26 },
});

export const dashboardStats = AdminDashboardStats.parse({
  books: {
    total: books.length,
    published: books.filter((book) => book.status === "published").length,
  },
  institutions: schools.length,
  classes: classes.length,
  teachers: teachers.length,
  kids: 48,
  parents: 36,
  revenueThisMonth: 20400,
  mrr: 18000,
  activeSubscriptions: subscriptions.length,
});

export type SchoolDetail = {
  school: School;
  classes: ClassRoom[];
  teachers: TeacherProfile[];
  subscription: Subscription | null;
};

export function schoolDetail(id: number): SchoolDetail | null {
  const school = schools.find((item) => item.id === id);
  if (!school) return null;
  return {
    school,
    classes: classes.filter((item) => item.schoolId === id),
    teachers: teachers.filter((item) => item.schoolId === id),
    subscription: subscriptionBySchoolId[id] ?? null,
  };
}
