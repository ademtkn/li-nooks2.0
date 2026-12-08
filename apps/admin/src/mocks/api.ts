import { delay } from "@/mocks/delay";
import {
  appVersions,
  authors,
  books,
  categories,
  coinSettings,
  coupons,
  dashboardStats,
  homeSections,
  invoices,
  languages,
  levels,
  messages,
  plans,
  publishers,
  report,
  revisions,
  schoolDetail,
  schools,
  subscriptions,
  topics,
} from "@/mocks/fixtures";
import type { BookDetail, BookStatus, Locale, SendMessageRequest } from "@linooks/contracts";

export type BookFilters = {
  q: string;
  language: "all" | Locale;
  level: string;
  status: "all" | BookStatus;
  categoryId: number | "all";
};

export async function fetchStats() {
  await delay();
  return dashboardStats;
}

export function filterBooks<T extends BookDetail>(filters: BookFilters, source: readonly T[]): T[] {
  const q = filters.q.trim().toLowerCase();
  return source.filter((book) => {
    if (filters.language !== "all" && book.languageCode !== filters.language) return false;
    if (filters.level !== "all" && book.levelCode !== filters.level) return false;
    if (filters.status !== "all" && book.status !== filters.status) return false;
    if (
      filters.categoryId !== "all" &&
      !book.categories.some((item) => item.id === filters.categoryId)
    ) {
      return false;
    }
    if (!q) return true;
    const author = book.author?.name.toLowerCase() ?? "";
    return book.title.toLowerCase().includes(q) || author.includes(q);
  });
}

export async function fetchBooks(filters: BookFilters) {
  await delay();
  return filterBooks(filters, books);
}

export async function fetchBook(id: number) {
  await delay();
  return books.find((book) => book.id === id) ?? null;
}

export async function fetchRevisions(bookId: number) {
  await delay();
  return revisions.filter((item) => item.bookId === bookId);
}

export async function fetchLanguages() {
  await delay();
  return languages;
}

export async function fetchLevels() {
  await delay();
  return levels;
}

export async function fetchCategories() {
  await delay();
  return categories;
}

export async function fetchAuthors() {
  await delay();
  return authors;
}

export async function fetchPublishers() {
  await delay();
  return publishers;
}

export async function fetchTopics() {
  await delay();
  return topics;
}

export async function fetchSchools() {
  await delay();
  return schools;
}

export async function fetchSchool(id: number) {
  await delay();
  return schoolDetail(id);
}

export async function fetchPlans() {
  await delay();
  return plans;
}

export async function fetchCoupons() {
  await delay();
  return coupons;
}

export async function fetchCoinSettings() {
  await delay();
  return coinSettings;
}

export async function fetchAppVersions() {
  await delay();
  return appVersions;
}

export async function fetchHomeSections() {
  await delay();
  return homeSections;
}

export async function fetchWallet() {
  await delay();
  return {
    revenueThisMonth: dashboardStats.revenueThisMonth,
    mrr: dashboardStats.mrr,
    subscriptions,
    invoices,
  };
}

export async function fetchMessages() {
  await delay();
  return messages;
}

export async function sendMessageMock(input: SendMessageRequest) {
  await delay();
  return { queued: true as const, subject: input.subject };
}

export async function fetchReport() {
  await delay();
  return report;
}
