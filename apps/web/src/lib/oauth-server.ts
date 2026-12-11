import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import {
  ApiError,
  Locale,
  LoginResponse,
  OAuthLoginRequest,
  OAuthProvider,
  OAuthUrlResponse,
} from "@linooks/contracts";
import { type NextRequest, NextResponse } from "next/server";

const BASE = (
  process.env.API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:3001/api/v1"
).replace(/\/$/, "");
const NO_STORE = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };
const destinations = new Set(["/kid", "/pricing", "/dashboard", "/deputy-dashboard"]);
const name = (request: NextRequest, suffix: string) =>
  `${request.nextUrl.protocol === "https:" ? "__Host-" : ""}ln_oauth_${suffix}`;
const cookieOptions = (request: NextRequest, apple = false) => ({
  httpOnly: true,
  secure: request.nextUrl.protocol === "https:",
  sameSite: apple && request.nextUrl.protocol === "https:" ? ("none" as const) : ("lax" as const),
  path: "/",
  maxAge: 600,
});
export function oauthFailure(status = 400) {
  return NextResponse.json(
    ApiError.parse({
      error: {
        code: status === 503 ? "INTERNAL" : "UNAUTHENTICATED",
        message: "Sign-in could not be completed",
      },
    }),
    { status, headers: NO_STORE },
  );
}
async function upstream(path: string, init?: RequestInit) {
  return fetch(`${BASE}${path}`, {
    ...init,
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
}
function clearFlow(response: NextResponse, request: NextRequest) {
  response.cookies.set(name(request, "flow"), "", { ...cookieOptions(request), maxAge: 0 });
  return response;
}
function flow(request: NextRequest, state: unknown, provider: OAuthProvider) {
  let value: { state: string; provider: string; next: string; locale: string };
  try {
    value = JSON.parse(
      Buffer.from(request.cookies.get(name(request, "flow"))?.value ?? "", "base64url").toString(
        "utf8",
      ),
    );
  } catch {
    throw new Error("Invalid flow");
  }
  if (
    typeof state !== "string" ||
    !/^[a-f0-9]{64}$/.test(state) ||
    value.provider !== provider ||
    typeof value.state !== "string" ||
    value.state.length !== state.length ||
    !timingSafeEqual(Buffer.from(state), Buffer.from(value.state)) ||
    !destinations.has(value.next) ||
    !Locale.safeParse(value.locale).success
  )
    throw new Error("Invalid flow");
  return value;
}
export async function boundedOAuthBody(request: NextRequest) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("Empty body");
  const chunks: Uint8Array[] = [];
  let length = 0;
  while (true) {
    const part = await reader.read();
    if (part.done) break;
    length += part.value.length;
    if (length > 32768) {
      await reader.cancel();
      throw new Error("Body too large");
    }
    chunks.push(part.value);
  }
  return Buffer.concat(chunks).toString("utf8");
}
function sameOrigin(request: NextRequest) {
  return request.headers.get("origin") === request.nextUrl.origin;
}
function secret() {
  const value = process.env.OAUTH_COOKIE_SECRET ?? "";
  if (value.length < 64) throw new Error("OAuth cookie key unavailable");
  return createHash("sha256").update(value).digest();
}
function seal(session: LoginResponse) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", secret(), iv);
  const data = Buffer.concat([
    cipher.update(JSON.stringify({ session, expires: Date.now() + 60000 })),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64url");
}
function unseal(value: string) {
  const data = Buffer.from(value, "base64url");
  if (data.length < 29 || data.length > 12000) throw new Error("Invalid handoff");
  const cipher = createDecipheriv("aes-256-gcm", secret(), data.subarray(0, 12));
  cipher.setAuthTag(data.subarray(12, 28));
  const result = JSON.parse(
    Buffer.concat([cipher.update(data.subarray(28)), cipher.final()]).toString("utf8"),
  );
  if (!Number.isSafeInteger(result.expires) || result.expires <= Date.now())
    throw new Error("Expired handoff");
  return LoginResponse.parse(result.session);
}

export async function startOAuth(request: NextRequest) {
  const provider = OAuthProvider.safeParse(request.nextUrl.searchParams.get("provider"));
  if (!provider.success) return oauthFailure();
  const locale = Locale.catch("en").parse(request.nextUrl.searchParams.get("lang"));
  const next = request.nextUrl.searchParams.get("next") ?? "/kid";
  if (!destinations.has(next)) return oauthFailure();
  const origin = process.env.OAUTH_WEB_ORIGIN?.trim() || request.nextUrl.origin;
  if (origin !== request.nextUrl.origin) return oauthFailure();
  const redirectUri =
    provider.data === "apple"
      ? `${origin}/api/oauth/apple/callback`
      : `${origin}/oauth/callback?provider=google`;
  try {
    if (provider.data === "apple") secret();
    const result = await upstream(
      `/auth/oauth/${provider.data}/url?${new URLSearchParams({ redirectUri })}`,
    );
    if (!result.ok) return oauthFailure(result.status === 503 ? 503 : 400);
    const payload = OAuthUrlResponse.parse(await result.json());
    const url = new URL(payload.url);
    if (
      url.protocol !== "https:" ||
      url.hostname !== (provider.data === "apple" ? "appleid.apple.com" : "accounts.google.com")
    )
      return oauthFailure();
    const state = url.searchParams.get("state");
    if (!state || !/^[a-f0-9]{64}$/.test(state)) return oauthFailure();
    const response = NextResponse.json(payload, { headers: NO_STORE });
    response.cookies.set(
      name(request, "flow"),
      Buffer.from(JSON.stringify({ provider: provider.data, state, next, locale })).toString(
        "base64url",
      ),
      cookieOptions(request, provider.data === "apple"),
    );
    return response;
  } catch {
    return oauthFailure(503);
  }
}

export async function completeOAuth(request: NextRequest) {
  if (!sameOrigin(request)) return oauthFailure(403);
  try {
    const input = OAuthLoginRequest.parse(JSON.parse(await boundedOAuthBody(request)));
    const state = request.headers.get("x-oauth-state");
    const context = flow(request, state, input.provider);
    const result = await upstream(`/auth/oauth/${input.provider}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-OAuth-State": state as string,
        "Accept-Language": context.locale,
      },
      body: JSON.stringify(input),
    });
    if (!result.ok) return clearFlow(oauthFailure(result.status === 503 ? 503 : 401), request);
    const session = LoginResponse.parse(await result.json());
    const response = NextResponse.json(session, {
      headers: { ...NO_STORE, "X-OAuth-Return": `${context.next}?lang=${context.locale}` },
    });
    return clearFlow(response, request);
  } catch {
    return clearFlow(oauthFailure(), request);
  }
}

export async function appleCallback(request: NextRequest) {
  const errorUrl = new URL("/oauth/callback?provider=apple&error=failed", request.nextUrl.origin);
  try {
    if (request.nextUrl.protocol !== "https:") throw new Error("Apple requires HTTPS");
    const fields = new URLSearchParams(await boundedOAuthBody(request));
    const state = fields.get("state");
    const context = flow(request, state, "apple");
    errorUrl.searchParams.set("lang", context.locale);
    if (fields.get("error")) {
      errorUrl.searchParams.set("error", "cancelled");
      return clearFlow(NextResponse.redirect(errorUrl, 303), request);
    }
    if (fields.getAll("id_token").length !== 1 || fields.getAll("state").length !== 1)
      throw new Error("Ambiguous callback");
    const input = OAuthLoginRequest.parse({ provider: "apple", idToken: fields.get("id_token") });
    const result = await upstream("/auth/oauth/apple", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-OAuth-State": state as string,
        "Accept-Language": context.locale,
      },
      body: JSON.stringify(input),
    });
    if (!result.ok) throw new Error("Identity verification failed");
    const session = LoginResponse.parse(await result.json());
    const response = NextResponse.redirect(
      new URL(`/oauth/callback?provider=apple&lang=${context.locale}`, request.nextUrl.origin),
      303,
    );
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    response.cookies.set(name(request, "handoff"), seal(session), {
      ...cookieOptions(request),
      maxAge: 60,
      sameSite: "strict",
    });
    response.cookies.set(name(request, "return"), `${context.next}?lang=${context.locale}`, {
      ...cookieOptions(request),
      maxAge: 60,
      sameSite: "strict",
    });
    return clearFlow(response, request);
  } catch {
    return clearFlow(NextResponse.redirect(errorUrl, 303), request);
  }
}

export async function consumeOAuth(request: NextRequest) {
  if (!sameOrigin(request)) return oauthFailure(403);
  const options = { ...cookieOptions(request), maxAge: 0 };
  try {
    const session = unseal(request.cookies.get(name(request, "handoff"))?.value ?? "");
    const next = request.cookies.get(name(request, "return"))?.value ?? "/kid";
    if (!destinations.has(next.split("?")[0])) throw new Error("Invalid return");
    const response = NextResponse.json(session, {
      headers: { ...NO_STORE, "X-OAuth-Return": next },
    });
    response.cookies.set(name(request, "handoff"), "", options);
    response.cookies.set(name(request, "return"), "", options);
    return response;
  } catch {
    const response = oauthFailure(401);
    response.cookies.set(name(request, "handoff"), "", options);
    response.cookies.set(name(request, "return"), "", options);
    return response;
  }
}
