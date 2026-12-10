import type { BookStatus, HomeSectionType, Locale } from "@linooks/contracts";

export function formatNumber(value: number) {
  return new Intl.NumberFormat("tr-TR").format(value);
}

export function formatMoney(amount: number, currency: "KGS" | "USD" = "KGS") {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat("tr-TR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

/** Current time as an offset timestamp (Asia/Bishkek, UTC+6). */
export function nowOffset() {
  const shifted = new Date(Date.now() + 6 * 60 * 60 * 1000);
  return shifted.toISOString().replace(/\.\d{3}Z$/, "+06:00");
}

export function localeLabel(code: Locale) {
  if (code === "ky") return "Кыргызча";
  if (code === "ru") return "Русский";
  return "English";
}

export function bookStatusLabel(status: BookStatus) {
  if (status === "published") return "Yayında";
  if (status === "archived") return "Arşiv";
  return "Taslak";
}

export function bookStatusTone(status: BookStatus): "good" | "warn" | "neutral" {
  if (status === "published") return "good";
  if (status === "draft") return "warn";
  return "neutral";
}

const homeSectionLabels: Record<HomeSectionType, string> = {
  continue_reading: "Devam",
  by_level: "Seviye",
  popular: "Popüler",
  new: "Yeni",
  video: "Video",
  topics: "Konular",
};

export function homeSectionLabel(type: HomeSectionType) {
  return homeSectionLabels[type];
}
