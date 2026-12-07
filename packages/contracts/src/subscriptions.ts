import { z } from "zod";
import { Id, IsoDate } from "./common";
import {
  Currency,
  PaymentProvider,
  SubscriptionStatus,
  SubscriptionTier,
} from "./enums";

export const Plan = z.object({
  id: Id,
  name: z.string(),
  tier: SubscriptionTier,
  price: z.number().positive(),
  currency: Currency,
  durationDays: z.number().int().min(1),
  features: z.array(z.string()),
});
export type Plan = z.infer<typeof Plan>;

/** Freemium yükseltme ekranı verisi: mevcut plan + satın alınabilir planlar. */
export const UpgradeOptions = z.object({
  currentPlan: Plan.nullable(),
  availablePlans: z.array(Plan),
  trialAvailable: z.boolean(),
  trialDays: z.number().int().min(0).default(0),
});
export type UpgradeOptions = z.infer<typeof UpgradeOptions>;

export const Subscription = z.object({
  id: Id,
  plan: Plan,
  tier: SubscriptionTier,
  status: SubscriptionStatus,
  startedAt: IsoDate,
  expiresAt: IsoDate.nullable(),
  autoRenew: z.boolean(),
  source: PaymentProvider,
  seatsUsed: z.number().int().optional(),
  seatsMax: z.number().int().optional(),
});
export type Subscription = z.infer<typeof Subscription>;

/** Web ödemesi başlatma (sağlayıcı oturumu döner). */
export const CreateSubscriptionRequest = z.object({
  planId: Id,
  provider: z.enum(["finansline"]),
  successUrl: z.string().url(),
  cancelUrl: z.string().url(),
});
export type CreateSubscriptionRequest = z.infer<typeof CreateSubscriptionRequest>;

export const CheckoutSession = z.object({
  provider: z.enum(["finansline"]),
  redirectUrl: z.string().url(),
});
export type CheckoutSession = z.infer<typeof CheckoutSession>;

/** Mobil IAP doğrulama. */
export const VerifyIapRequest = z.object({
  planId: Id,
  provider: z.enum(["apple_iap", "google_play"]),
  receipt: z.string(),
});
export type VerifyIapRequest = z.infer<typeof VerifyIapRequest>;

export const RedeemCodeRequest = z.object({ code: z.string().max(64) });
export type RedeemCodeRequest = z.infer<typeof RedeemCodeRequest>;

/** Ödeme sağlayıcı webhook'u (ham veri geçişi; iç ayrıştırma API'de). */
export const PaymentWebhookEvent = z.object({
  provider: PaymentProvider,
  type: z.string(),
  raw: z.record(z.string(), z.unknown()),
});
export type PaymentWebhookEvent = z.infer<typeof PaymentWebhookEvent>;

export const InvoiceSummary = z.object({
  id: Id,
  amount: z.number(),
  currency: Currency,
  status: z.enum(["paid", "refunded", "open"]),
  issuedAt: IsoDate,
  downloadUrl: z.string().url().nullable(),
});
export type InvoiceSummary = z.infer<typeof InvoiceSummary>;
