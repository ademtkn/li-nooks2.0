import { alternatesFor, localeUrl, locales } from "@/i18n/config";
import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/pricing", "/privacy", "/terms"].flatMap((path) =>
    locales.map((locale) => ({
      url: localeUrl(path, locale),
      alternates: { languages: alternatesFor(path, locale).languages },
    })),
  );
}
