import { type KeyObject, createHash, generateKeyPairSync, randomUUID, sign } from "node:crypto";
import { ApiError, LoginResponse, OAuthUrlResponse, SessionResponse } from "@linooks/contracts";
import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { argon2id, hash } from "argon2";
import { count, eq, inArray } from "drizzle-orm";
import type { InjectOptions } from "fastify";
import { DatabaseService } from "../src/database/database.service";
import {
  auditLogs,
  oauthIdentities,
  parentProfiles,
  refreshTokens,
  subscriptions,
  users,
} from "../src/database/schema";
import { RedisService } from "../src/infrastructure/redis.service";

const IP = "198.51.100.247";
const googleClient = "synthetic-google-integration-client";
const appleClient = "test.linooks.integration.apple";
const redirectUri = "http://localhost:3000/auth/callback";
const appleRedirectUri = "https://app.example.test/auth/callback";
const envKeys = [
  "GOOGLE_CLIENT_ID",
  "APPLE_CLIENT_ID",
  "OAUTH_REDIRECT_URIS",
  "RATE_LIMIT_AUTH_MAX",
  "RATE_LIMIT_MAX",
] as const;

describe("OAuth HTTP integration (real sessions/DB/Redis, synthetic fixed-endpoint provider responses)", () => {
  let app: NestFastifyApplication | undefined;
  let db: DatabaseService;
  let redis: RedisService;
  let fetchSpy: jest.SpyInstance;
  let applePrivateKey: KeyObject;
  let appleJwk: Record<string, unknown>;
  const prefix = `oauthit-${randomUUID().replaceAll("-", "")}`;
  const actorIds = new Set<string>();
  const stateKeys = new Set<string>();
  const googleTokens = new Map<string, Record<string, unknown>>();
  const oldEnv = new Map(envKeys.map((key) => [key, process.env[key]]));
  const privilegedEmails = new Map<string, string>();
  let parentSession: LoginResponse;
  let parentToken = "";
  const flowKey = (state: string) =>
    `linooks:oauth:${createHash("sha256").update(state).digest("hex")}`;

  function request(options: InjectOptions) {
    if (!app) throw new Error("Synthetic app not initialized");
    return app.inject({ remoteAddress: IP, ...options });
  }
  function error(
    response: { statusCode: number; json: () => unknown },
    status: number,
    code: string,
  ) {
    expect(response.statusCode).toBe(status);
    expect(ApiError.parse(response.json()).error.code).toBe(code);
  }
  function claims(label: string, overrides: Record<string, unknown> = {}) {
    const now = Math.floor(Date.now() / 1000);
    return {
      iss: "https://accounts.google.com",
      aud: googleClient,
      sub: `${prefix}-${label}`,
      iat: now - 20,
      exp: now + 300,
      email: `${prefix}-${label}@example.test`,
      email_verified: true,
      name: "Synthetic OAuth family",
      ...overrides,
    };
  }
  function googleToken(label: string, overrides: Record<string, unknown> = {}) {
    const token = `synthetic-google-token-${randomUUID()}`;
    googleTokens.set(token, claims(label, overrides));
    return token;
  }
  function appleToken(label: string, overrides: Record<string, unknown> = {}) {
    const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const header = encode({ alg: "RS256", kid: "synthetic-http-key" });
    const payload = encode(
      claims(label, { iss: "https://appleid.apple.com", aud: appleClient, ...overrides }),
    );
    return `${header}.${payload}.${sign("RSA-SHA256", Buffer.from(`${header}.${payload}`), applePrivateKey).toString("base64url")}`;
  }
  async function login(provider: "google" | "apple", token: string, state?: string) {
    return request({
      method: "POST",
      url: `/api/v1/auth/oauth/${provider}`,
      headers: { "accept-language": "ky", ...(state ? { "x-oauth-state": state } : {}) },
      payload: { provider, idToken: token },
    });
  }
  function session(response: { statusCode: number; json: () => unknown }) {
    expect(response.statusCode).toBe(200);
    const value = LoginResponse.parse(response.json());
    actorIds.add(value.user.id);
    return value;
  }
  async function flow(provider: "google" | "apple" = "google") {
    const uri = provider === "google" ? redirectUri : appleRedirectUri;
    const response = await request({
      method: "GET",
      url: `/api/v1/auth/oauth/${provider}/url?redirectUri=${encodeURIComponent(uri)}`,
    });
    expect(response.statusCode).toBe(200);
    const url = new URL(OAuthUrlResponse.parse(response.json()).url);
    const state = url.searchParams.get("state") ?? "";
    const nonce = url.searchParams.get("nonce") ?? "";
    stateKeys.add(flowKey(state));
    return { url, state, nonce };
  }
  beforeAll(async () => {
    process.env.GOOGLE_CLIENT_ID = googleClient;
    process.env.APPLE_CLIENT_ID = appleClient;
    process.env.OAUTH_REDIRECT_URIS = `${redirectUri},${appleRedirectUri}`;
    process.env.RATE_LIMIT_AUTH_MAX = "1000";
    process.env.RATE_LIMIT_MAX = "10000";
    const pair = generateKeyPairSync("rsa", { modulusLength: 2048 });
    applePrivateKey = pair.privateKey;
    appleJwk = {
      ...pair.publicKey.export({ format: "jwk" }),
      kid: "synthetic-http-key",
      alg: "RS256",
      use: "sig",
    };
    fetchSpy = jest.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === "https://oauth2.googleapis.com/tokeninfo") {
        expect(init?.method).toBe("POST");
        expect(init?.redirect).toBe("error");
        const token = new URLSearchParams(String(init?.body)).get("id_token") ?? "";
        const value = googleTokens.get(token);
        return new Response(JSON.stringify(value ?? {}), { status: value ? 200 : 400 });
      }
      if (url === "https://appleid.apple.com/auth/keys")
        return new Response(JSON.stringify({ keys: [appleJwk] }));
      throw new Error("Unexpected outbound provider URL in isolated OAuth test");
    });
    const { createApplication } = await import("../src/application");
    app = await createApplication({ logger: process.env.OAUTH_TEST_LOGGING === "true" });
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
    db = app.get(DatabaseService);
    redis = app.get(RedisService);
    const passwordHash = await hash(`synthetic-${randomUUID()}`, { type: argon2id });
    for (const role of ["teacher", "admin"] as const) {
      const id = randomUUID();
      const email = `${prefix}-${role}@example.test`;
      await db.db
        .insert(users)
        .values({ id, role, username: `${prefix}-${role}`, email, passwordHash, locale: "en" });
      actorIds.add(id);
      privilegedEmails.set(role, email);
    }
  });
  afterAll(async () => {
    try {
      if (db) {
        const ids = [...actorIds];
        if (ids.length) {
          await db.db.delete(oauthIdentities).where(inArray(oauthIdentities.userId, ids));
          await db.db.delete(parentProfiles).where(inArray(parentProfiles.userId, ids));
          await db.db.delete(refreshTokens).where(inArray(refreshTokens.userId, ids));
          await db.db.delete(auditLogs).where(eq(auditLogs.ip, IP));
          await db.db.delete(users).where(inArray(users.id, ids));
        }
      }
      if (redis?.client.status === "ready") {
        const ipHash = createHash("sha256").update(IP).digest("hex");
        await redis.client.del(
          `linooks:rate:auth:${ipHash}`,
          `linooks:rate:general:${ipHash}`,
          ...stateKeys,
        );
      }
    } finally {
      await app?.close();
      fetchSpy?.mockRestore();
      for (const key of envKeys) {
        const value = oldEnv.get(key);
        if (value === undefined) Reflect.deleteProperty(process.env, key);
        else process.env[key] = value;
      }
    }
  });

  it("creates a new parent and real bearer session with no paid subscription or exposed credentials", async () => {
    parentToken = googleToken("new-parent");
    parentSession = session(await login("google", parentToken));
    expect(parentSession.user).toMatchObject({
      role: "parent",
      name: "Synthetic OAuth family",
      locale: "ky",
    });
    expect(parentSession.accessToken).not.toBe(parentToken);
    expect(parentSession.user).not.toHaveProperty("passwordHash");
    const [row] = await db.db.select().from(users).where(eq(users.id, parentSession.user.id));
    expect(row.passwordHash).toMatch(/^\$argon2id\$/);
    const [subCount] = await db.db
      .select({ value: count() })
      .from(subscriptions)
      .where(eq(subscriptions.subscriberId, row.id));
    expect(subCount.value).toBe(0);
    const me = await request({
      method: "GET",
      url: "/api/v1/auth/me",
      headers: { authorization: `Bearer ${parentSession.accessToken}` },
    });
    expect(me.statusCode).toBe(200);
    expect(SessionResponse.parse(me.json()).user.id).toBe(row.id);
    error(
      await request({
        method: "GET",
        url: "/api/v1/subscriptions/me",
        headers: { authorization: `Bearer ${parentSession.accessToken}` },
      }),
      404,
      "NOT_FOUND",
    );
  });
  it("reuses the same provider subject atomically while issuing distinct server sessions", async () => {
    const responses = await Promise.all(
      Array.from({ length: 3 }, () => login("google", parentToken)),
    );
    const sessions = responses.map(session);
    expect(new Set(sessions.map((value) => value.user.id))).toEqual(
      new Set([parentSession.user.id]),
    );
    expect(new Set(sessions.map((value) => value.refreshToken)).size).toBe(3);
    const [linked] = await db.db
      .select({ value: count() })
      .from(oauthIdentities)
      .where(eq(oauthIdentities.userId, parentSession.user.id));
    expect(linked.value).toBe(1);
  });
  it.each(["teacher", "admin"])(
    "never links a verified provider email to an existing %s account",
    async (role) => {
      const token = googleToken(`link-${role}`, { email: privilegedEmails.get(role) });
      error(await login("google", token), 403, "FORBIDDEN");
      const [linked] = await db.db
        .select({ value: count() })
        .from(oauthIdentities)
        .where(eq(oauthIdentities.subject, `${prefix}-link-${role}`));
      expect(linked.value).toBe(0);
    },
  );
  it("persists callback state/nonce with expiration and consumes the nonce-bound callback once", async () => {
    const { url, state, nonce } = await flow();
    expect(url.origin + url.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(url.searchParams.get("response_type")).toBe("id_token");
    expect(state).toMatch(/^[a-f0-9]{64}$/);
    expect(nonce).toMatch(/^[a-f0-9]{64}$/);
    expect(await redis.client.ttl(flowKey(state))).toBeGreaterThan(590);
    expect(JSON.parse((await redis.client.get(flowKey(state))) ?? "{}")).toEqual({
      provider: "google",
      nonce,
    });
    error(
      await login("google", googleToken("callback", { nonce: "wrong-nonce" }), state),
      401,
      "UNAUTHENTICATED",
    );
    expect(await redis.client.exists(flowKey(state))).toBe(1);
    const token = googleToken("callback", { nonce });
    const value = session(await login("google", token, state));
    expect(value.user.role).toBe("parent");
    expect(await redis.client.exists(flowKey(state))).toBe(0);
    error(await login("google", token, state), 401, "UNAUTHENTICATED");
  });
  it("allows one real session for a concurrent duplicate callback", async () => {
    const { state, nonce } = await flow();
    const token = googleToken("concurrent-callback", { nonce });
    const responses = await Promise.all([
      login("google", token, state),
      login("google", token, state),
    ]);
    expect(responses.map((response) => response.statusCode).sort()).toEqual([200, 401]);
    const successful = responses.find((response) => response.statusCode === 200);
    if (!successful) throw new Error("Concurrent callback did not produce its expected session");
    const value = session(successful);
    const [total] = await db.db
      .select({ value: count() })
      .from(refreshTokens)
      .where(eq(refreshTokens.userId, value.user.id));
    expect(total.value).toBe(1);
  });
  it("rejects invalid/expired provider tokens and expired callback state with contract errors", async () => {
    error(await login("google", "synthetic-unrecognized-token"), 401, "UNAUTHENTICATED");
    error(
      await login("google", googleToken("expired", { exp: Math.floor(Date.now() / 1000) - 1 })),
      401,
      "UNAUTHENTICATED",
    );
    const { state, nonce } = await flow();
    await redis.client.del(flowKey(state));
    error(
      await login("google", googleToken("expired-flow", { nonce }), state),
      401,
      "UNAUTHENTICATED",
    );
  });
  it("rejects provider path/body mismatch, unknown providers and unregistered callback URLs", async () => {
    error(
      await request({
        method: "POST",
        url: "/api/v1/auth/oauth/apple",
        payload: { provider: "google", idToken: parentToken },
      }),
      400,
      "VALIDATION_ERROR",
    );
    error(
      await request({
        method: "POST",
        url: "/api/v1/auth/oauth/unknown",
        payload: { provider: "google", idToken: parentToken },
      }),
      400,
      "VALIDATION_ERROR",
    );
    error(
      await request({
        method: "GET",
        url: `/api/v1/auth/oauth/google/url?redirectUri=${encodeURIComponent("https://evil.example/callback")}`,
      }),
      400,
      "VALIDATION_ERROR",
    );
  });
  it("verifies an Apple RS256 token through the fixed mocked JWKS endpoint and returns a Free parent", async () => {
    const { state, nonce, url } = await flow("apple");
    expect(url.origin).toBe("https://appleid.apple.com");
    const value = session(
      await login("apple", appleToken("apple-parent", { nonce, email_verified: "true" }), state),
    );
    expect(value.user.role).toBe("parent");
    const [linked] = await db.db
      .select()
      .from(oauthIdentities)
      .where(eq(oauthIdentities.userId, value.user.id));
    expect(linked.provider).toBe("apple");
    const [paid] = await db.db
      .select({ value: count() })
      .from(subscriptions)
      .where(eq(subscriptions.subscriberId, value.user.id));
    expect(paid.value).toBe(0);
  });
  it("rejects a disabled linked account and invalidates its existing bearer session", async () => {
    await db.db
      .update(users)
      .set({ status: "inactive" })
      .where(eq(users.id, parentSession.user.id));
    try {
      error(await login("google", parentToken), 403, "FORBIDDEN");
      error(
        await request({
          method: "GET",
          url: "/api/v1/auth/me",
          headers: { authorization: `Bearer ${parentSession.accessToken}` },
        }),
        401,
        "UNAUTHENTICATED",
      );
    } finally {
      await db.db
        .update(users)
        .set({ status: "active" })
        .where(eq(users.id, parentSession.user.id));
    }
  });
  it("never sends ID tokens in provider request URLs or writes them into audit metadata", async () => {
    expect(
      fetchSpy.mock.calls.every(([url]) =>
        ["https://oauth2.googleapis.com/tokeninfo", "https://appleid.apple.com/auth/keys"].includes(
          String(url),
        ),
      ),
    ).toBe(true);
    const audit = await db.db.select().from(auditLogs).where(eq(auditLogs.ip, IP));
    expect(audit.length).toBeGreaterThan(0);
    const serialized = JSON.stringify(audit);
    expect(serialized).not.toContain(parentToken);
    expect(serialized).not.toContain(parentSession.accessToken);
    expect(serialized).not.toContain(parentSession.refreshToken);
  });
});
