"use client";

import { type ReactNode, createContext, useContext, useMemo } from "react";
import type { Locale } from "./config";
import type { ClientKey } from "./dictionary";
import { type Params, format } from "./format";

type I18n = { locale: Locale; t: (key: ClientKey, params?: Params) => string };

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({
  locale,
  messages,
  children,
}: {
  locale: Locale;
  messages: Record<ClientKey, string>;
  children: ReactNode;
}) {
  const value = useMemo<I18n>(
    () => ({ locale, t: (key, params) => format(messages[key], params) }),
    [locale, messages],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n must be used inside I18nProvider");
  return value;
}
