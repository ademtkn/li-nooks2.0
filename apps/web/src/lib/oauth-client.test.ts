import assert from "node:assert/strict";
import test from "node:test";
import { OAuthClientError, beginOAuth, finishOAuth } from "./oauth-client";

const state = "a".repeat(64);
const session = {
  accessToken: "synthetic-access",
  refreshToken: "synthetic-refresh",
  user: {
    id: "00000000-0000-4000-8000-000000000001",
    role: "parent",
    name: "Synthetic Parent",
    email: null,
    locale: "en",
  },
};
const json = (value: unknown, status = 200, headers = {}) =>
  new Response(JSON.stringify(value), { status, headers });
const errorKind = (kind: OAuthClientError["kind"]) => (error: unknown) =>
  error instanceof OAuthClientError && error.kind === kind;

test("provider start only accepts the configured provider domain and safe destinations", async () => {
  assert.equal(
    await beginOAuth("google", "en", "/kid", async () =>
      json({ url: `https://accounts.google.com/o/oauth2/v2/auth?state=${state}` }),
    ),
    `https://accounts.google.com/o/oauth2/v2/auth?state=${state}`,
  );
  await assert.rejects(
    beginOAuth("apple", "en", "/kid", async () =>
      json({ url: "https://evil.example.invalid/login" }),
    ),
    errorKind("failed"),
  );
  await assert.rejects(beginOAuth("google", "en", "//evil.example.invalid"), errorKind("failed"));
});
test("unconfigured provider, network loss and cancellation remain recoverable errors", async () => {
  await assert.rejects(
    beginOAuth("google", "en", "/kid", async () => json({}, 503)),
    errorKind("unavailable"),
  );
  await assert.rejects(
    beginOAuth("google", "en", "/kid", async () => {
      throw new TypeError("offline");
    }),
    errorKind("offline"),
  );
  await assert.rejects(
    finishOAuth("https://web.example.invalid/oauth/callback?provider=google#error=access_denied"),
    errorKind("cancelled"),
  );
});
test("Google fragment posts token and state in request body/header, never in a fetch URL", async () => {
  const result = await finishOAuth(
    `https://web.example.invalid/oauth/callback?provider=google#id_token=synthetic-id-token&state=${state}`,
    async (input, init) => {
      assert.equal(input, "/api/oauth/complete");
      assert.equal(new Headers(init?.headers).get("X-OAuth-State"), state);
      assert.deepEqual(JSON.parse(String(init?.body)), {
        provider: "google",
        idToken: "synthetic-id-token",
      });
      return json(session, 200, { "X-OAuth-Return": "/pricing?lang=ru" });
    },
  );
  assert.equal(result.target, "/pricing?lang=ru");
  assert.equal(result.session.user.role, "parent");
});
test("ambiguous Google fragments are rejected before any request", async () => {
  let called = false;
  await assert.rejects(
    finishOAuth(
      `https://web.example.invalid/oauth/callback?provider=google#id_token=synthetic-token&state=${state}&state=${state}`,
      async () => {
        called = true;
        return json(session);
      },
    ),
    errorKind("failed"),
  );
  assert.equal(called, false);
});
test("Apple consumes the encrypted HttpOnly handoff without reading tokens from URLs", async () => {
  const result = await finishOAuth(
    "https://web.example.invalid/oauth/callback?provider=apple",
    async (input, init) => {
      assert.equal(input, "/api/oauth/consume");
      assert.equal(init?.method, "POST");
      assert.equal(init?.credentials, "same-origin");
      return json(session);
    },
  );
  assert.equal(result.target, "/kid");
});
test("a successful response cannot inject an external return destination", async () => {
  await assert.rejects(
    finishOAuth("https://web.example.invalid/oauth/callback?provider=apple", async () =>
      json(session, 200, { "X-OAuth-Return": "https://evil.example.invalid" }),
    ),
    errorKind("failed"),
  );
});
