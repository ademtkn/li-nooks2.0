/** Sunucu tarafı sözlük. İstemci bileşenleri bunu import etmez (bkz. client.tsx). */
import en from "@locales/en.json";
import ky from "@locales/ky.json";
import ru from "@locales/ru.json";
import type { Locale } from "./config";
import { type Params, format } from "./format";

export type MessageKey = keyof typeof en;

// Tip: ru/ky içinde eksik anahtar varsa typecheck kırılır.
const dictionaries: Record<Locale, Record<MessageKey, string>> = { en, ru, ky };

export type Translate = (key: MessageKey, params?: Params) => string;

export const getTranslator =
  (locale: Locale): Translate =>
  (key, params) =>
    format(dictionaries[locale][key], params);

/** Panel ekranlarından istemcinin ihtiyaç duyduğu `w*` anahtarları. */
const panelKeys = [
  "w24",
  "w39",
  "w126",
  "w157",
  "w158",
  "w162",
  "w165",
  "w166",
  "w167",
  "w168",
  "w179",
  "w184",
  "w192",
  "w193",
  "w236",
  "w239",
  "w254",
  "w256",
  "w257",
  "w258",
  "w285",
  "w525",
  "w526",
  "w527",
  "w528",
  "w529",
  "w530",
  "w531",
  "w533",
  "w188",
  "w897",
  "w984",
  "w988",
  "w989",
  "w992",
  "w993",
  "w994",
  "w995",
  "w996",
  "w997",
  "w998",
  "w999",
  "w1000",
  "w1001",
  "w1002",
  "w1003",
  "w1004",
  "w1005",

  "w1009",
] as const satisfies readonly MessageKey[];

export type ClientKey = Exclude<MessageKey, `w${number}`> | (typeof panelKeys)[number];

export function getClientMessages(locale: Locale): Record<ClientKey, string> {
  const all = dictionaries[locale];
  const wanted = new Set<string>(panelKeys);
  return Object.fromEntries(
    Object.entries(all).filter(([key]) => !/^w\d+$/.test(key) || wanted.has(key)),
  ) as Record<ClientKey, string>;
}
