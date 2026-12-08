import type { BookDetail, BookSummary } from "@linooks/contracts";

/** Mock kütüphane — Hafta 3'te API'ye bağlanacak (booksApi.list). */
export const mockBooks: BookSummary[] = [
  {
    id: 1,
    title: "The Turnip",
    coverUrl: "",
    languageCode: "ru",
    levelCode: "L2",
    ageRating: "4+",
    readMinutes: 5,
    pageCount: 11,
    rating: 5,
    hasAudio: true,
    hasParentVoice: true,
    hasQuiz: true,
    status: "published",
  },
  {
    id: 2,
    title: "Тигрёнок",
    coverUrl: "",
    languageCode: "ru",
    levelCode: "L4",
    ageRating: "8+",
    readMinutes: 10,
    pageCount: 11,
    rating: 5,
    hasAudio: true,
    hasParentVoice: false,
    hasQuiz: true,
    status: "published",
  },
  {
    id: 3,
    title: "Менин досум",
    coverUrl: "",
    languageCode: "ky",
    levelCode: "L3",
    ageRating: "7+",
    readMinutes: 12,
    pageCount: 12,
    rating: 4,
    hasAudio: false,
    hasParentVoice: false,
    hasQuiz: false,
    status: "published",
  },
  {
    id: 4,
    title: "Achoo!",
    coverUrl: "",
    languageCode: "en",
    levelCode: "L1",
    ageRating: "4+",
    readMinutes: 1,
    pageCount: 4,
    rating: 4,
    hasAudio: true,
    hasParentVoice: false,
    hasQuiz: false,
    status: "published",
  },
];

const byId = (id: number): BookDetail => {
  const b = mockBooks.find((x) => x.id === id) ?? mockBooks[0];
  return {
    ...b,
    description: { en: "Test description", ru: "Тестовое описание", ky: "Сыноо сүрөттөмө" },
    author: { id: 1, name: "Test Author" },
    publisher: "Test Publisher",
    year: 2026,
    categories: [
      { id: 1, title: { en: "Fairy tales", ru: "Сказки", ky: "Жомоктор" }, iconUrl: null, order: 0 },
    ],
    topics: ["animals"],
    quiz: b.hasQuiz ? { id: 1, questionCount: 3 } : null,
    seriesTitle: null,
  };
};

export const getBookDetail = byId;

/** Okuyucu mock sayfaları (renkli yer tutucular; Hafta 3: gerçek sayfa görselleri + ses). */
export const mockPages = [
  { bg: "#FBF6EC", emoji: "🌱", text: "Once upon a time..." },
  { bg: "#FFF3D6", emoji: "🌾", text: "A big turnip grew..." },
  { bg: "#E8F4FF", emoji: "👴", text: "Grandfather pulled..." },
  { bg: "#EFFCE8", emoji: "👵", text: "Grandmother came..." },
  { bg: "#FFF0F2", emoji: "👧", text: "Granddaughter came..." },
  { bg: "#F3EEFF", emoji: "🐕", text: "The dog came..." },
  { bg: "#E8FFF8", emoji: "🐈", text: "The cat came..." },
  { bg: "#FFF9E6", emoji: "🐭", text: "The mouse came..." },
  { bg: "#EEF3FF", emoji: "💪", text: "They pulled together..." },
  { bg: "#FFEFE8", emoji: "🌰", text: "And out it came!" },
  { bg: "#FBF6EC", emoji: "🎉", text: "The End" },
];
