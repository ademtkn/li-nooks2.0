import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { ApiError, LoginResponse } from "@linooks/contracts";
import { NextRequest, type NextResponse } from "next/server";
import { appleCallback, completeOAuth, consumeOAuth, startOAuth } from "./oauth-server";

const origin = "https://web.example.test";
const state = "a".repeat(64);
const session = LoginResponse.parse({
  accessToken: "synthetic-server-access-token",
  refreshToken: "synthetic-server-refresh-token",
  user: {
    id: "00000000-0000-4000-8000-000000000021",
    role: "parent",
    name: "Synthetic family",
    email: "family@example.test",
    locale: "ky",
  },
});
type Call = { url: URL; init: RequestInit };
function harness(
  t: TestContext,
  handler?: (call: Call) => Response | Promise<Response> | undefined,
) {
  const oldSecret = process.env.OAUTH_COOKIE_SECRET;
  const oldOrigin = process.env.OAUTH_WEB_ORIGIN;
  process.env.OAUTH_COOKIE_SECRET = "synthetic-cookie-encryption-secret-for-web-tests-".repeat(3);
  Reflect.deleteProperty(process.env, "OAUTH_WEB_ORIGIN");
  t.after(() => {
    if (oldSecret === undefined) Reflect.deleteProperty(process.env, "OAUTH_COOKIE_SECRET");
    else process.env.OAUTH_COOKIE_SECRET = oldSecret;
    if (oldOrigin === undefined) Reflect.deleteProperty(process.env, "OAUTH_WEB_ORIGIN");
    else process.env.OAUTH_WEB_ORIGIN = oldOrigin;
  });
  const calls: Call[] = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (input: Parameters<typeof fetch>[0], init: RequestInit = {}) => {
      const call = { url: new URL(String(input)), init };
      calls.push(call);
      const custom = handler?.(call);
      if (custom) return custom;
      if (call.url.pathname.endsWith("/url")) {
        const apple = call.url.pathname.includes("/apple/");
        const url = new URL(
          apple
            ? "https://appleid.apple.com/auth/authorize"
            : "https://accounts.google.com/o/oauth2/v2/auth",
        );
        url.search = new URLSearchParams({
          state,
          nonce: "synthetic-nonce",
          redirect_uri: call.url.searchParams.get("redirectUri") ?? "",
        }).toString();
        return Response.json({ url: url.href });
      }
      if (/\/auth\/oauth\/(google|apple)$/.test(call.url.pathname)) return Response.json(session);
      throw new Error("Unexpected synthetic OAuth upstream path");
    },
  );
  return { calls };
}
type RequestOptions = {
  base?: string;
  method?: "GET" | "POST";
  origin?: string | null;
  cookie?: string;
  body?: string;
  headers?: Record<string, string>;
};
function request(path: string, options: RequestOptions = {}) {
  const base = options.base ?? origin;
  return new NextRequest(new URL(path, base), {
    method: options.method ?? "GET",
    headers: {
      host: new URL(base).host,
      ...(options.origin === null ? {} : { origin: options.origin ?? base }),
      ...(options.cookie ? { cookie: options.cookie } : {}),
      ...options.headers,
    },
    ...(options.body === undefined ? {} : { body: options.body }),
  });
}
function cookies(response: NextResponse, overrides: Record<string, string> = {}) {
  return response.cookies
    .getAll()
    .filter((cookie) => cookie.maxAge !== 0)
    .map((cookie) => `${cookie.name}=${encodeURIComponent(overrides[cookie.name] ?? cookie.value)}`)
    .join("; ");
}
async function started(
  provider: "google" | "apple" = "google",
  next = "/pricing",
  lang = "ky",
  base = origin,
) {
  const response = await startOAuth(
    request(`/api/oauth/start?${new URLSearchParams({ provider, next, lang })}`, { base }),
  );
  assert.equal(response.status, 200);
  return response;
}
async function appleHandoff() {
  const flow = await started("apple");
  const response = await appleCallback(
    request("/api/oauth/apple/callback", {
      method: "POST",
      origin: "https://appleid.apple.com",
      cookie: cookies(flow),
      body: new URLSearchParams({ state, id_token: "synthetic-apple-id-token" }).toString(),
      headers: { "content-type": "application/x-www-form-urlencoded" },
    }),
  );
  assert.equal(response.status, 303);
  return response;
}
async function failure(response: NextResponse, status: number) {
  assert.equal(response.status, status);
  assert.ok(ApiError.safeParse(await response.json()).success);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.equal(response.headers.get("Referrer-Policy"), "no-referrer");
}

test("Google start obtains only the API-approved provider URL and sets an HttpOnly Lax flow cookie", async (t) => {
  const { calls } = harness(t);
  const response = await started("google", "/pricing", "ru", "http://localhost:3000");
  const payload = await response.json();
  assert.equal(new URL(payload.url).hostname, "accounts.google.com");
  assert.equal(
    calls[0].url.searchParams.get("redirectUri"),
    "http://localhost:3000/oauth/callback?provider=google",
  );
  assert.equal(calls[0].init.redirect, "error");
  assert.equal(calls[0].init.cache, "no-store");
  const cookie = response.cookies.get("ln_oauth_flow");
  assert.ok(cookie);
  assert.equal(cookie.httpOnly, true);
  assert.equal(cookie.sameSite, "lax");
  assert.equal(cookie.secure, false);
  assert.equal(cookie.path, "/");
  assert.equal(cookie.maxAge, 600);
  assert.deepEqual(JSON.parse(Buffer.from(cookie.value, "base64url").toString()), {
    provider: "google",
    state,
    next: "/pricing",
    locale: "ru",
  });
  assert.doesNotMatch(JSON.stringify(payload), /synthetic-server-access|synthetic-server-refresh/);
});
test("Apple HTTPS start uses a Secure SameSite=None __Host flow cookie for form_post", async (t) => {
  const { calls } = harness(t);
  const response = await started("apple");
  const cookie = response.cookies.get("__Host-ln_oauth_flow");
  assert.ok(cookie);
  assert.equal(cookie.httpOnly, true);
  assert.equal(cookie.secure, true);
  assert.equal(cookie.sameSite, "none");
  assert.equal(cookie.path, "/");
  assert.equal(cookie.domain, undefined);
  assert.equal(calls[0].url.searchParams.get("redirectUri"), `${origin}/api/oauth/apple/callback`);
});
test("start rejects unapproved next destinations and configured-origin mismatches before any upstream request", async (t) => {
  const { calls } = harness(t);
  for (const next of [
    "https://evil.example",
    "//evil.example",
    "/admin",
    "/kid?next=https://evil.example",
  ]) {
    await failure(
      await startOAuth(
        request(`/api/oauth/start?${new URLSearchParams({ provider: "google", next })}`),
      ),
      400,
    );
  }
  process.env.OAUTH_WEB_ORIGIN = "https://different.example.test";
  await failure(await startOAuth(request("/api/oauth/start?provider=google")), 400);
  assert.equal(calls.length, 0);
});
test("start blocks an evil provider host, malformed state and unavailable upstream", async (t) => {
  let url = `https://accounts.google.com.evil.example/auth?state=${state}`;
  let unavailable = false;
  harness(t, () => (unavailable ? Response.json({}, { status: 503 }) : Response.json({ url })));
  await failure(await startOAuth(request("/api/oauth/start?provider=google")), 400);
  url = "https://accounts.google.com/o/oauth2/v2/auth?state=invalid";
  await failure(await startOAuth(request("/api/oauth/start?provider=google")), 400);
  unavailable = true;
  await failure(await startOAuth(request("/api/oauth/start?provider=google")), 503);
});
test("complete forwards the matching HttpOnly flow state to API, returns only its session body and clears flow", async (t) => {
  const { calls } = harness(t);
  const flow = await started();
  const response = await completeOAuth(
    request("/api/oauth/complete", {
      method: "POST",
      cookie: cookies(flow),
      body: JSON.stringify({ provider: "google", idToken: "synthetic-google-id-token" }),
      headers: { "content-type": "application/json", "x-oauth-state": state },
    }),
  );
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), session);
  assert.equal(response.headers.get("X-OAuth-Return"), "/pricing?lang=ky");
  const call = calls.at(-1);
  assert.ok(call);
  assert.equal(call.url.pathname.endsWith("/auth/oauth/google"), true);
  assert.equal(new Headers(call.init.headers).get("X-OAuth-State"), state);
  assert.equal(new Headers(call.init.headers).get("Accept-Language"), "ky");
  assert.deepEqual(JSON.parse(String(call.init.body)), {
    provider: "google",
    idToken: "synthetic-google-id-token",
  });
  assert.equal(response.cookies.get("__Host-ln_oauth_flow")?.maxAge, 0);
  assert.doesNotMatch(
    response.headers.get("X-OAuth-Return") ?? "",
    /synthetic-server|synthetic-google/,
  );
  assert.doesNotMatch(call.url.href, /synthetic-google-id-token/);
});
test("complete rejects absent/wrong flow, cross-origin, malformed and oversized payloads without forwarding credentials", async (t) => {
  const { calls } = harness(t);
  const flow = await started();
  const cookie = cookies(flow);
  const body = JSON.stringify({ provider: "google", idToken: "synthetic-google-id-token" });
  const cases: { options: RequestOptions; status: number }[] = [
    { options: { cookie: undefined, body, headers: { "x-oauth-state": state } }, status: 400 },
    { options: { cookie, body, headers: { "x-oauth-state": "b".repeat(64) } }, status: 400 },
    {
      options: {
        cookie,
        body,
        origin: "https://evil.example",
        headers: { "x-oauth-state": state },
      },
      status: 403,
    },
    { options: { cookie, body, origin: null, headers: { "x-oauth-state": state } }, status: 403 },
    { options: { cookie, body: "{", headers: { "x-oauth-state": state } }, status: 400 },
    {
      options: {
        cookie,
        body: JSON.stringify({ provider: "google", idToken: "x".repeat(33000) }),
        headers: { "x-oauth-state": state, "content-length": "1" },
      },
      status: 400,
    },
    {
      options: {
        cookie,
        body: JSON.stringify({ provider: "apple", idToken: "synthetic-apple-id-token" }),
        headers: { "x-oauth-state": state },
      },
      status: 400,
    },
  ];
  const count = calls.length;
  for (const { options, status } of cases)
    await failure(
      await completeOAuth(request("/api/oauth/complete", { ...options, method: "POST" })),
      status,
    );
  assert.equal(calls.length, count);
});
test("a rejected or malformed upstream session never becomes a client session and clears the pending flow", async (t) => {
  let mode: "denied" | "malformed" = "denied";
  harness(t, (call) =>
    call.url.pathname.endsWith("/url")
      ? undefined
      : mode === "denied"
        ? Response.json({ error: { code: "UNAUTHENTICATED", message: "private" } }, { status: 401 })
        : Response.json({ accessToken: "bad" }),
  );
  const flow = await started();
  for (const status of [401, 400]) {
    const response = await completeOAuth(
      request("/api/oauth/complete", {
        method: "POST",
        cookie: cookies(flow),
        body: JSON.stringify({ provider: "google", idToken: "synthetic-google-id-token" }),
        headers: { "x-oauth-state": state },
      }),
    );
    await failure(response, status);
    assert.equal(response.cookies.get("__Host-ln_oauth_flow")?.maxAge, 0);
    mode = "malformed";
  }
});
test("Apple form_post creates an opaque encrypted HttpOnly handoff and consume returns its API session only on same origin", async (t) => {
  const { calls } = harness(t);
  const handoff = await appleHandoff();
  const location = handoff.headers.get("location") ?? "";
  assert.equal(new URL(location).pathname, "/oauth/callback");
  assert.doesNotMatch(
    location,
    /synthetic-apple-id-token|synthetic-server-access|synthetic-server-refresh/,
  );
  const sealed = handoff.cookies.get("__Host-ln_oauth_handoff");
  assert.ok(sealed);
  assert.equal(sealed.httpOnly, true);
  assert.equal(sealed.secure, true);
  assert.equal(sealed.sameSite, "strict");
  assert.equal(sealed.maxAge, 60);
  assert.doesNotMatch(
    Buffer.from(sealed.value, "base64url").toString("utf8"),
    /synthetic-server-access|synthetic-server-refresh/,
  );
  const count = calls.length;
  await failure(
    await consumeOAuth(
      request("/api/oauth/consume", {
        method: "POST",
        cookie: cookies(handoff),
        origin: "https://evil.example",
      }),
    ),
    403,
  );
  const response = await consumeOAuth(
    request("/api/oauth/consume", { method: "POST", cookie: cookies(handoff) }),
  );
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), session);
  assert.equal(response.headers.get("X-OAuth-Return"), "/pricing?lang=ky");
  assert.equal(calls.length, count);
  for (const suffix of ["handoff", "return"])
    assert.equal(response.cookies.get(`__Host-ln_oauth_${suffix}`)?.maxAge, 0);
});
test("tampered, expired or invalid-return Apple handoffs fail closed and clear both cookies", async (t) => {
  harness(t);
  const handoff = await appleHandoff();
  const sealed = handoff.cookies.get("__Host-ln_oauth_handoff");
  assert.ok(sealed);
  const changed = Buffer.from(sealed.value, "base64url");
  changed[changed.length - 1] ^= 1;
  const variants = [
    cookies(handoff, { "__Host-ln_oauth_handoff": changed.toString("base64url") }),
    cookies(handoff, { "__Host-ln_oauth_return": "//evil.example" }),
    "",
  ];
  for (const cookie of variants) {
    const response = await consumeOAuth(request("/api/oauth/consume", { method: "POST", cookie }));
    await failure(response, 401);
    assert.ok(response.cookies.getAll().every((value) => value.maxAge === 0));
  }
  const future = Date.now() + 60001;
  t.mock.method(Date, "now", () => future);
  const expired = await consumeOAuth(
    request("/api/oauth/consume", { method: "POST", cookie: cookies(handoff) }),
  );
  await failure(expired, 401);
  assert.ok(expired.cookies.getAll().every((value) => value.maxAge === 0));
});
test("Apple cancellation clears flow and redirects with no provider verification or credential URL", async (t) => {
  const { calls } = harness(t);
  const flow = await started("apple");
  const count = calls.length;
  const response = await appleCallback(
    request("/api/oauth/apple/callback", {
      method: "POST",
      origin: "https://appleid.apple.com",
      cookie: cookies(flow),
      body: new URLSearchParams({ state, error: "access_denied" }).toString(),
    }),
  );
  assert.equal(response.status, 303);
  assert.equal(calls.length, count);
  const location = new URL(response.headers.get("location") ?? origin);
  assert.equal(location.searchParams.get("error"), "cancelled");
  assert.equal(response.cookies.get("__Host-ln_oauth_flow")?.maxAge, 0);
  assert.doesNotMatch(location.href, /synthetic-server|id_token/);
});
