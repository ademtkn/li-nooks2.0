import { z } from "zod";
import { Id } from "./common";
import { HomeSectionType } from "./enums";
import { ActiveStatus } from "./common";

/** Admin: ana sayfa bölümü düzenleme. */
export const HomeSectionUpsert = z.object({
  type: HomeSectionType,
  title: z.string().min(1).max(120),
  bookIds: z.array(Id).max(100),
  order: z.number().int().default(0),
  status: ActiveStatus.default("active"),
});
export type HomeSectionUpsert = z.infer<typeof HomeSectionUpsert>;

/** Sürüm yönetimi. */
export const AppVersion = z.object({
  id: Id,
  platform: z.enum(["ios", "android"]),
  minVersion: z.string(),
  latestVersion: z.string(),
  forceUpdate: z.boolean(),
  updateMessage: z.string().nullable(),
});
export type AppVersion = z.infer<typeof AppVersion>;

export const Coupon = z.object({
  id: Id,
  code: z.string(),
  planId: Id.nullable(),
  discountPercent: z.number().int().min(0).max(100).nullable(),
  validUntil: z.string().datetime({ offset: true }).nullable(),
  maxRedemptions: z.number().int().nullable(),
  redemptions: z.number().int().default(0),
});
export type Coupon = z.infer<typeof Coupon>;

/** Admin ana ekran özeti. */
export const AdminDashboardStats = z.object({
  books: z.object({ total: z.number().int(), published: z.number().int() }),
  institutions: z.number().int(),
  classes: z.number().int(),
  teachers: z.number().int(),
  kids: z.number().int(),
  parents: z.number().int(),
  revenueThisMonth: z.number(),
  mrr: z.number(),
  activeSubscriptions: z.number().int(),
});
export type AdminDashboardStats = z.infer<typeof AdminDashboardStats>;
