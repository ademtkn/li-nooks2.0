import { type Locale, isLocale } from "@/i18n/config";
import { type MessageKey, getTranslator } from "@/i18n/dictionary";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export type LocaleParams = { params: Promise<{ locale: string }> };

export async function readLocale(params: LocaleParams["params"]): Promise<Locale> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return locale;
}

/** canonical/hreflang burada değil, `SeoLinks` bileşenindedir. */
export async function pageMetadata(
  params: LocaleParams["params"],
  options: { title: MessageKey | ((locale: Locale) => string); index?: boolean },
): Promise<Metadata> {
  const locale = await readLocale(params);
  const t = getTranslator(locale);
  const title = typeof options.title === "function" ? options.title(locale) : t(options.title);
  const description = t("meta.home.description");
  return {
    title,
    description,
    robots: options.index === false ? { index: false, follow: false } : undefined,
    openGraph: {
      title,
      description,
      siteName: "li-nooks",
      locale,
      type: "website",
      images: ["/home/app-icon.png"],
    },
  };
}
