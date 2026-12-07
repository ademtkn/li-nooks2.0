import { z } from "zod";
import { Locale } from "./common";

/** Sistem rolleri (JWT içindeki role alanı). */
export const Role = z.enum(["parent", "teacher", "deputy", "admin"]);
export type Role = z.infer<typeof Role>;

/** Çocuğun okuma modu. */
export const KidReadMode = z.enum(["read", "listen"]);
export type KidReadMode = z.infer<typeof KidReadMode>;

/** Okuma kaynağı. */
export const ReadingSource = z.enum(["app", "web"]);
export type ReadingSource = z.infer<typeof ReadingSource>;

/** Kitap yayın durumu (admin). */
export const BookStatus = z.enum(["draft", "published", "archived"]);
export type BookStatus = z.infer<typeof BookStatus>;

/** Quiz soru tipi. */
export const QuestionType = z.enum(["multiple_choice", "true_false"]);
export type QuestionType = z.infer<typeof QuestionType>;

/** Mağaza ürün tipi. */
export const StoreItemKind = z.enum(["avatar", "wallpaper", "character"]);
export type StoreItemKind = z.infer<typeof StoreItemKind>;

/** Abonelik katmanı (free = freemium başlangıç hesabı). */
export const SubscriptionTier = z.enum(["free", "individual", "class", "school"]);
export type SubscriptionTier = z.infer<typeof SubscriptionTier>;

/** Sosyal giriş sağlayıcıları (Feri uygulamasıyla aynı seçenekler). */
export const OAuthProvider = z.enum(["google", "apple"]);
export type OAuthProvider = z.infer<typeof OAuthProvider>;

export const SubscriptionStatus = z.enum([
  "trialing",
  "active",
  "past_due",
  "canceled",
  "expired",
]);
export type SubscriptionStatus = z.infer<typeof SubscriptionStatus>;

/** Ödeme sağlayıcı. */
export const PaymentProvider = z.enum([
  "finansline", // web ödeme — Kırgızistan, uzlaşma: Bakai Bank
  "stripe", // yedek: uluslararası genişleme
  "apple_iap",
  "google_play",
  "manual",
]);
export type PaymentProvider = z.infer<typeof PaymentProvider>;

/** Mesaj gönderen tipi (alıcı açısından görünür). */
export const MessageSenderKind = z.enum(["system", "teacher", "deputy", "admin"]);
export type MessageSenderKind = z.infer<typeof MessageSenderKind>;

export const NotificationType = z.enum([
  "message",
  "assignment",
  "quiz_result",
  "reward",
  "system",
  "app_update",
]);
export type NotificationType = z.infer<typeof NotificationType>;

export const AssignmentStatus = z.enum([
  "assigned",
  "in_progress",
  "completed",
  "overdue",
]);
export type AssignmentStatus = z.infer<typeof AssignmentStatus>;

/** Coin hareket tipi. */
export const CoinAction = z.enum(["earn", "spend"]);
export type CoinAction = z.infer<typeof CoinAction>;

/** Ana sayfa bölüm tipi. */
export const HomeSectionType = z.enum([
  "continue_reading",
  "by_level",
  "popular",
  "new",
  "video",
  "topics",
]);
export type HomeSectionType = z.infer<typeof HomeSectionType>;

/** Sınıf katılma isteği durumu. */
export const JoinRequestStatus = z.enum(["pending", "approved", "rejected"]);
export type JoinRequestStatus = z.infer<typeof JoinRequestStatus>;

/** Zaman hazır ayarları (raporlar). */
export const PeriodPreset = z.enum(["today", "week", "month", "custom"]);
export type PeriodPreset = z.infer<typeof PeriodPreset>;

/** Para birimi. */
export const Currency = z.enum(["KGS", "USD"]);
export type Currency = z.infer<typeof Currency>;

export { Locale };
