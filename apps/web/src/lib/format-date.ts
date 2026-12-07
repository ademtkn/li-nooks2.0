import type { Locale } from "@/i18n/config";

export const formatDate = (iso: string, locale: Locale): string =>
  new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Bishkek",
  }).format(new Date(iso));
