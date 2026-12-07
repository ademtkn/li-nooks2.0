import { SESSION_COOKIE } from "@/lib/session-cookie";

const MAX_AGE_SECONDS = 60 * 60 * 12;

export function writeSessionCookie() {
  document.cookie = `${SESSION_COOKIE}=1; Path=/; Max-Age=${MAX_AGE_SECONDS}; SameSite=Lax`;
}

export function clearSessionCookie() {
  document.cookie = `${SESSION_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}
