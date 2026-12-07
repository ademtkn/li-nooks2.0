"use client";

import { LOCALE_PARAM, type Locale, isLocale } from "@/i18n/config";
import { useEffect } from "react";

/** Eski sitenin `li-nooks.com/#ky` bağlantıları çalışmaya devam etsin. */
export function LegacyHashLocale({ locale }: { locale: Locale }) {
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (isLocale(hash) && hash !== locale) {
      window.location.replace(`${window.location.pathname}?${LOCALE_PARAM}=${hash}`);
    }
  }, [locale]);
  return null;
}
