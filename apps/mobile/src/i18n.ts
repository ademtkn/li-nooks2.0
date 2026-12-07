import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import ky from "../locales/ky.json";
import ru from "../locales/ru.json";

/**
 * Dil yapılandırması: en = kod içi varsayılan (resources üzerinden en.json yoksa
 * fallbackLng "en" + kaynak İngilizce anahtar olarak tutulur).
 * ky/ru dosyaları: apps/mobile/locales/ (sahip tarafından teslim edildi — docs/12).
 */
void i18n.use(initReactI18next).init({
  resources: {
    ky: { translation: ky },
    ru: { translation: ru },
    en: {
      translation: {
        common: {
          loading: "Loading...",
          continue: "Continue",
          cancel: "Cancel",
          save: "Save",
        },
        auth: {
          login: "Log in",
          createAccount: "Create account",
          continueWithGoogle: "Continue with Google",
          continueWithApple: "Continue with Apple",
          email: "Email",
          password: "Password",
          whoIsReading: "Who is reading?",
        },
        home: {
          greeting: "Hello",
          continueReading: "Continue reading",
          booksRead: "Books read",
          listened: "Listened",
          quizzes: "Quizzes",
          streak: "Day streak",
        },
        tabs: {
          home: "Home",
          explore: "Explore",
          store: "Store",
          messages: "Messages",
          profile: "Profile",
        },
      },
    },
  },
  lng: "ky",
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});

export default i18n;
