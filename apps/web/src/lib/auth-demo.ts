import type { ClientKey } from "@/i18n/dictionary";
import { ApiError, EmailRegisterRequest } from "@linooks/contracts";

/** Return validation results only; signup credentials never become demo state. */
export function validateEmailPreview(input: unknown) {
  const result = EmailRegisterRequest.safeParse(input);
  return result.success
    ? { success: true as const }
    : { success: false as const, fields: result.error.flatten().fieldErrors };
}

/** Render shared ApiError codes with local copy instead of exposing server details. */
export function authErrorKey(error: unknown): ClientKey {
  const parsed = ApiError.safeParse(error);
  if (!parsed.success) return "common.error";
  if (parsed.data.error.code === "RATE_LIMITED") return "auth.rateLimited";
  if (parsed.data.error.code === "UNAUTHENTICATED") return "auth.invalidCredentials";
  return "common.error";
}
