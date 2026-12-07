import type { Locale } from "@linooks/contracts";

export type { Locale };

export const locales = ["en", "ru", "ky"] as const satisfies readonly Locale[];
export const localeNames: Record<Locale, string> = {
  en: "English",
  ru: "Русский",
  ky: "Кыргызча",
};
export const LOCALE_COOKIE = "ln_locale";
export const LOCALE_PARAM = "lang";
/** SEO için tek canonical alan adı (docs/07). */
export const CANONICAL_ORIGIN = "https://www.li-nooks.com";

export const isLocale = (value: unknown): value is Locale =>
  typeof value === "string" && (locales as readonly string[]).includes(value);

/** `.kg` alan adları Kırgızca, diğer her şey İngilizce açılır. */
export function defaultLocaleForHost(host: string | null | undefined): Locale {
  const name = (host ?? "").toLowerCase().split(":")[0]?.replace(/\.$/, "") ?? "";
  return name.endsWith(".kg") ? "ky" : "en";
}

/** Öncelik: adresteki `?lang=` → saklanan seçim (çerez) → alan adı. */
export function resolveLocale(input: {
  query?: string | null;
  cookie?: string | null;
  host?: string | null;
}): Locale {
  if (isLocale(input.query)) return input.query;
  if (isLocale(input.cookie)) return input.cookie;
  return defaultLocaleForHost(input.host);
}

export function localeUrl(path: string, locale: Locale): string {
  const clean = path === "/" ? "/" : path.replace(/\/$/, "");
  const query = locale === "en" ? "" : `?${LOCALE_PARAM}=${locale}`;
  return `${CANONICAL_ORIGIN}${clean}${query}`;
}

export function alternatesFor(path: string, locale: Locale) {
  return {
    canonical: localeUrl(path, locale),
    languages: {
      en: localeUrl(path, "en"),
      ru: localeUrl(path, "ru"),
      ky: localeUrl(path, "ky"),
      "x-default": localeUrl(path, "en"),
    },
  };
}
