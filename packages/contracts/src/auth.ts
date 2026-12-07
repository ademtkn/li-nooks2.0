import { z } from "zod";
import { Id, IsoDate, Locale, Uuid } from "./common";
import { OAuthProvider, Role } from "./enums";

/** Ortak giriş isteği (veli/öğretmen/kurum). */
export const LoginRequest = z.object({
  username: z.string().min(2).max(64),
  password: z.string().min(8).max(128),
});
export type LoginRequest = z.infer<typeof LoginRequest>;

/** E-posta ile hesap oluşturma (yeni kayıt → Free plan). */
export const EmailRegisterRequest = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
  fullName: z.string().min(1).max(120),
  locale: Locale.default("en"),
});
export type EmailRegisterRequest = z.infer<typeof EmailRegisterRequest>;

/** Sosyal giriş: Google/Apple kimlik doğrulama (idToken). */
export const OAuthLoginRequest = z.object({
  provider: OAuthProvider,
  idToken: z.string().min(10),
});
export type OAuthLoginRequest = z.infer<typeof OAuthLoginRequest>;

export const OAuthUrlRequest = z.object({
  provider: OAuthProvider,
  redirectUri: z.string().url(),
});
export type OAuthUrlRequest = z.infer<typeof OAuthUrlRequest>;

export const OAuthUrlResponse = z.object({ url: z.string().url() });
export type OAuthUrlResponse = z.infer<typeof OAuthUrlResponse>;

export const AuthUser = z.object({
  id: Uuid,
  role: Role,
  name: z.string(),
  email: z.string().email().nullable(),
  locale: Locale,
  schoolId: Id.nullable().optional(),
  avatarUrl: z.string().url().nullable().optional(),
});
export type AuthUser = z.infer<typeof AuthUser>;

export const LoginResponse = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  user: AuthUser,
});
export type LoginResponse = z.infer<typeof LoginResponse>;

export const RefreshRequest = z.object({ refreshToken: z.string() });
export type RefreshRequest = z.infer<typeof RefreshRequest>;

/** Çocuk PIN girişi (veli oturumu üzerinden). */
export const KidPinRequest = z.object({
  kidId: Id,
  pin: z.string().regex(/^\d{4}$/),
});
export type KidPinRequest = z.infer<typeof KidPinRequest>;

export const ChangePasswordRequest = z.object({
  currentPassword: z.string().min(8),
  newPassword: z.string().min(8).max(128),
});
export type ChangePasswordRequest = z.infer<typeof ChangePasswordRequest>;

export const PasswordResetRequestRequest = z.object({ email: z.string().email() });
export type PasswordResetRequestRequest = z.infer<typeof PasswordResetRequestRequest>;

export const PasswordResetConfirmRequest = z.object({
  token: z.string(),
  newPassword: z.string().min(8).max(128),
});
export type PasswordResetConfirmRequest = z.infer<typeof PasswordResetConfirmRequest>;

/** Oturum içeriği: /auth/me cevabı. */
export const SessionResponse = z.object({
  user: AuthUser,
  kids: z
    .array(z.object({ id: Id, name: z.string(), avatarUrl: z.string().nullable() }))
    .optional(),
  expiresAt: IsoDate,
});
export type SessionResponse = z.infer<typeof SessionResponse>;
