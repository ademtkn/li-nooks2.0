import { z } from "zod";

/** Dil kodu: kırgızca, rusça, ingilizce (isteğe göre diğerleri eklenir). */
export const Locale = z.enum(["ky", "ru", "en"]);
export type Locale = z.infer<typeof Locale>;

export const Uuid = z.string().uuid();
export const Id = z.number().int().positive();
export const IsoDate = z.string().datetime({ offset: true });

/** Tekil kayıtlarda ortak zaman damgaları. */
export const AuditStamp = z.object({
  createdAt: IsoDate,
  updatedAt: IsoDate,
});
export type AuditStamp = z.infer<typeof AuditStamp>;

/** Sayfalama isteği (query parametreleri). */
export const Pagination = z.object({
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(100).default(20),
});
export type Pagination = z.infer<typeof Pagination>;

export const PageMeta = z.object({
  page: z.number(),
  perPage: z.number(),
  total: z.number(),
  totalPages: z.number(),
});
export type PageMeta = z.infer<typeof PageMeta>;

/** Liste cevap zarfı: { data: T[], meta: PageMeta } */
export const listResponse = <T extends z.ZodTypeAny>(item: T) =>
  z.object({ data: z.array(item), meta: PageMeta });
export type ListResponse<T> = { data: T[]; meta: PageMeta };

export const ErrorCode = z.enum([
  "VALIDATION_ERROR",
  "UNAUTHENTICATED",
  "FORBIDDEN",
  "NOT_FOUND",
  "CONFLICT",
  "RATE_LIMITED",
  "PAYMENT_REQUIRED",
  "INTERNAL",
]);
export type ErrorCode = z.infer<typeof ErrorCode>;

/** Tüm hata cevaplarının tek formatı (4 istemci de bunu bilir). */
export const ApiError = z.object({
  error: z.object({
    code: ErrorCode,
    message: z.string(),
    details: z
      .array(z.object({ field: z.string().optional(), message: z.string() }))
      .optional(),
    requestId: z.string().optional(),
  }),
});
export type ApiError = z.infer<typeof ApiError>;

/** Genel aktif/pasif durumu. */
export const ActiveStatus = z.enum(["active", "inactive"]);
export type ActiveStatus = z.infer<typeof ActiveStatus>;
