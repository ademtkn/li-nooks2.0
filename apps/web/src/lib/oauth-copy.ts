import type { Locale } from "@linooks/contracts";
const copy = {
  en: {
    lead: "Continue with a family account",
    waiting: "Connecting…",
    completing: "Completing sign-in…",
    unavailable: "This sign-in provider is not available yet. Please try again later.",
    cancelled: "Sign-in was cancelled. You can try again.",
    failed: "Sign-in could not be completed. Please start again.",
    offline: "Connection unavailable. Check your connection and try again.",
    back: "Back to sign-in",
  },
  ru: {
    lead: "Продолжить с семейным аккаунтом",
    waiting: "Подключение…",
    completing: "Завершаем вход…",
    unavailable: "Вход через этот сервис пока недоступен. Попробуйте позже.",
    cancelled: "Вход отменён. Можно попробовать снова.",
    failed: "Не удалось войти. Начните вход заново.",
    offline: "Нет соединения. Проверьте подключение и повторите попытку.",
    back: "Вернуться ко входу",
  },
  ky: {
    lead: "Үй-бүлөлүк аккаунт менен улантуу",
    waiting: "Туташууда…",
    completing: "Кирүү аяктап жатат…",
    unavailable: "Бул кызмат аркылуу кирүү азырынча жеткиликсиз. Кийинчерээк кайталаңыз.",
    cancelled: "Кирүү жокко чыгарылды. Кайра аракет кылсаңыз болот.",
    failed: "Кирүү ишке ашкан жок. Кайра баштаңыз.",
    offline: "Байланыш жок. Интернетти текшерип, кайра аракет кылыңыз.",
    back: "Кирүүгө кайтуу",
  },
} as const;
export const oauthText = (locale: Locale, key: keyof typeof copy.en) => copy[locale][key];
