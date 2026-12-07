import { createHash, randomUUID } from "node:crypto";
import { ApiError, LoginResponse, Role, SessionResponse } from "@linooks/contracts";
import { ConfigService } from "@nestjs/config";
import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { argon2id, hash } from "argon2";
import { and, eq, inArray, or } from "drizzle-orm";
import type { InjectOptions, LightMyRequestResponse } from "fastify";
import { DatabaseService } from "../src/database/database.service";
import { type UserRecord, auditLogs, refreshTokens, users } from "../src/database/schema";
import { RedisService } from "../src/infrastructure/redis.service";

const TEST_IP = "198.51.100.240";
const LIMIT_IP = "198.51.100.241";
const tokenHash = (token: string): string => createHash("sha256").update(token).digest("hex");

describe("Auth HTTP integration (real PostgreSQL and Redis)", () => {
  let app: NestFastifyApplication | undefined;
  let database: DatabaseService | undefined;
  let redis: RedisService | undefined;
  const fixtures = new Map<Role, UserRecord>();
  const fixtureIds: string[] = [];
  const password = `synthetic-${randomUUID()}`;
  const previousAuthLimit = process.env.RATE_LIMIT_AUTH_MAX;
  const previousGeneralLimit = process.env.RATE_LIMIT_MAX;

  async function cleanRateKeys(): Promise<void> {
    if (!redis || redis.client.status !== "ready") return;
    const keys = [TEST_IP, LIMIT_IP].flatMap((ip) => {
      const ipHash = tokenHash(ip);
      return [`linooks:rate:auth:${ipHash}`, `linooks:rate:general:${ipHash}`];
    });
    await redis.client.del(...keys);
  }

  function request(options: InjectOptions): Promise<LightMyRequestResponse> {
    if (!app) throw new Error("Integration application is not initialized");
    return app.inject({ remoteAddress: TEST_IP, ...options });
  }

  function expectError(
    response: LightMyRequestResponse,
    status: number,
    code: ApiError["error"]["code"],
  ): void {
    expect(response.statusCode).toBe(status);
    const result = ApiError.parse(response.json());
    expect(result.error.code).toBe(code);
    expect(result.error.requestId).toBe(response.headers["x-request-id"]);
    expect(result.error.requestId).toEqual(expect.any(String));
    expect(response.body).not.toContain(password);
    expect(response.body).not.toContain("password_hash");
  }

  async function login(role: Role = "parent"): Promise<LoginResponse> {
    const user = fixtures.get(role);
    if (!user) throw new Error(`Missing synthetic ${role} fixture`);
    const response = await request({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { username: user.username, password },
    });
    expect(response.statusCode).toBe(200);
    return LoginResponse.parse(response.json());
  }

  beforeAll(async () => {
    // AppModule evaluates ConfigModule.forRoot while importing the application.
    process.env.RATE_LIMIT_AUTH_MAX = "100";
    process.env.RATE_LIMIT_MAX = "200";
    const { createApplication } = await import("../src/application");
    app = await createApplication({ logger: false });
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
    const fixtureDatabase = app.get(DatabaseService);
    database = fixtureDatabase;
    redis = app.get(RedisService);
    await cleanRateKeys();

    const passwordHash = await hash(password, { type: argon2id });
    for (const role of Role.options) {
      const id = randomUUID();
      fixtureIds.push(id);
      const [user] = await fixtureDatabase.db
        .insert(users)
        .values({
          id,
          role,
          username: `integration-${role}-${id}`,
          email: `${id}@example.test`,
          passwordHash,
          locale: "ky",
          status: "active",
        })
        .returning();
      fixtures.set(role, user);
    }
  });

  afterAll(async () => {
    try {
      if (database) {
        await database.db
          .delete(auditLogs)
          .where(
            or(
              inArray(auditLogs.actorId, fixtureIds),
              eq(auditLogs.ip, TEST_IP),
              eq(auditLogs.ip, LIMIT_IP),
            ),
          );
        if (fixtureIds.length) await database.db.delete(users).where(inArray(users.id, fixtureIds));
      }
    } finally {
      try {
        await cleanRateKeys();
      } finally {
        try {
          await app?.close();
        } finally {
          if (previousAuthLimit === undefined)
            Reflect.deleteProperty(process.env, "RATE_LIMIT_AUTH_MAX");
          else process.env.RATE_LIMIT_AUTH_MAX = previousAuthLimit;
          if (previousGeneralLimit === undefined)
            Reflect.deleteProperty(process.env, "RATE_LIMIT_MAX");
          else process.env.RATE_LIMIT_MAX = previousGeneralLimit;
        }
      }
    }
  });

  it("logs in and returns the contract session without credential fields", async () => {
    const result = await login();
    const fixture = fixtures.get("parent");
    expect(result.user).toEqual({
      id: fixture?.id,
      role: "parent",
      name: fixture?.username,
      email: fixture?.email,
      locale: "ky",
    });
    const response = await request({
      method: "GET",
      url: "/api/v1/auth/me",
      headers: { authorization: `Bearer ${result.accessToken}` },
    });
    expect(response.statusCode).toBe(200);
    const session = SessionResponse.parse(response.json());
    expect(session.user).toEqual(result.user);
    expect(Date.parse(session.expiresAt)).toBeGreaterThan(Date.now());
    expect(response.headers["cache-control"]).toBe("no-store");
    expect(response.body).not.toContain("password");
    expect(response.body).not.toContain(password);
  });

  it("returns the same unauthenticated error for a wrong password and an unknown username", async () => {
    const wrongPassword = await request({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { username: fixtures.get("parent")?.username, password: `wrong-${randomUUID()}` },
    });
    const unknownUsername = await request({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { username: `unknown-${randomUUID()}`, password },
    });
    for (const response of [wrongPassword, unknownUsername]) {
      expectError(response, 401, "UNAUTHENTICATED");
    }
    expect(wrongPassword.json().error.message).toBe(unknownUsername.json().error.message);
  });

  it("validates login payloads using the contract", async () => {
    const response = await request({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { username: "x", password: "short" },
    });
    expectError(response, 400, "VALIDATION_ERROR");
    expect(ApiError.parse(response.json()).error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: "username" }),
        expect.objectContaining({ field: "password" }),
      ]),
    );
  });

  it("requires a bearer token for the current session", async () => {
    expectError(await request({ method: "GET", url: "/api/v1/auth/me" }), 401, "UNAUTHENTICATED");
  });

  it("normalizes malformed JSON errors", async () => {
    const response = await request({
      method: "POST",
      url: "/api/v1/auth/login",
      headers: { "content-type": "application/json" },
      payload: '{"username":',
    });
    expectError(response, 400, "VALIDATION_ERROR");
  });

  it("normalizes unsupported media type errors", async () => {
    const response = await request({
      method: "POST",
      url: "/api/v1/auth/login",
      headers: { "content-type": "application/xml" },
      payload: "<login />",
    });
    expectError(response, 415, "VALIDATION_ERROR");
  });

  it("normalizes unknown route errors", async () => {
    expectError(
      await request({ method: "GET", url: `/api/v1/missing-${randomUUID()}` }),
      404,
      "NOT_FOUND",
    );
  });

  it("rotates refresh tokens and rejects replay of the previous token", async () => {
    const original = await login();
    const refreshed = await request({
      method: "POST",
      url: "/api/v1/auth/refresh",
      payload: { refreshToken: original.refreshToken },
    });
    expect(refreshed.statusCode).toBe(200);
    const next = LoginResponse.parse(refreshed.json());
    expect(next.refreshToken).not.toBe(original.refreshToken);
    expect(next.user).toEqual(original.user);
    const replay = await request({
      method: "POST",
      url: "/api/v1/auth/refresh",
      payload: { refreshToken: original.refreshToken },
    });
    expectError(replay, 401, "UNAUTHENTICATED");
    const me = await request({
      method: "GET",
      url: "/api/v1/auth/me",
      headers: { authorization: `Bearer ${next.accessToken}` },
    });
    expect(me.statusCode).toBe(200);
    SessionResponse.parse(me.json());
  });

  it("allows exactly one concurrent refresh of the same token", async () => {
    const original = await login();
    const responses = await Promise.all(
      [0, 1].map(() =>
        request({
          method: "POST",
          url: "/api/v1/auth/refresh",
          payload: { refreshToken: original.refreshToken },
        }),
      ),
    );
    expect(responses.map((response) => response.statusCode).sort()).toEqual([200, 401]);
    const winner = responses.find((response) => response.statusCode === 200);
    const loser = responses.find((response) => response.statusCode === 401);
    if (!winner || !loser) throw new Error("Expected one refresh winner and one rejected replay");
    LoginResponse.parse(winner.json());
    expectError(loser, 401, "UNAUTHENTICATED");
  });

  it("revokes both bearer access and refresh when logging out", async () => {
    const original = await login();
    const logout = await request({
      method: "POST",
      url: "/api/v1/auth/logout",
      headers: { authorization: `Bearer ${original.accessToken}` },
    });
    expect(logout.statusCode).toBe(204);
    expect(logout.body).toBe("");
    expectError(
      await request({
        method: "GET",
        url: "/api/v1/auth/me",
        headers: { authorization: `Bearer ${original.accessToken}` },
      }),
      401,
      "UNAUTHENTICATED",
    );
    expectError(
      await request({
        method: "POST",
        url: "/api/v1/auth/refresh",
        payload: { refreshToken: original.refreshToken },
      }),
      401,
      "UNAUTHENTICATED",
    );
  });

  it("denies login and existing tokens after the user becomes inactive", async () => {
    if (!database) throw new Error("Database unavailable");
    const original = await login();
    await database.db
      .update(users)
      .set({ status: "inactive" })
      .where(eq(users.id, original.user.id));
    try {
      expectError(
        await request({
          method: "POST",
          url: "/api/v1/auth/login",
          payload: { username: original.user.name, password },
        }),
        401,
        "UNAUTHENTICATED",
      );
      expectError(
        await request({
          method: "GET",
          url: "/api/v1/auth/me",
          headers: { authorization: `Bearer ${original.accessToken}` },
        }),
        401,
        "UNAUTHENTICATED",
      );
      expectError(
        await request({
          method: "POST",
          url: "/api/v1/auth/refresh",
          payload: { refreshToken: original.refreshToken },
        }),
        401,
        "UNAUTHENTICATED",
      );
    } finally {
      await database.db
        .update(users)
        .set({ status: "active" })
        .where(eq(users.id, original.user.id));
    }
  });

  it("persists hashed refresh credentials and atomic session audit events", async () => {
    if (!database) throw new Error("Database unavailable");
    const original = await login();
    const [session] = await database.db
      .select()
      .from(refreshTokens)
      .where(
        and(
          eq(refreshTokens.userId, original.user.id),
          eq(refreshTokens.tokenHash, tokenHash(original.refreshToken)),
        ),
      );
    expect(session).toBeDefined();
    expect(session.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(session.tokenHash).not.toBe(original.refreshToken);
    expect(session.revokedAt).toBeNull();
    const refreshed = await request({
      method: "POST",
      url: "/api/v1/auth/refresh",
      payload: { refreshToken: original.refreshToken },
    });
    expect(refreshed.statusCode).toBe(200);
    const next = LoginResponse.parse(refreshed.json());
    expect(
      (
        await request({
          method: "POST",
          url: "/api/v1/auth/logout",
          headers: { authorization: `Bearer ${next.accessToken}` },
        })
      ).statusCode,
    ).toBe(204);
    const [revoked] = await database.db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.id, session.id));
    expect(revoked.revokedAt).toBeInstanceOf(Date);
    expect(revoked.tokenHash).toBe(tokenHash(next.refreshToken));
    const events = await database.db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.entityId, session.id));
    expect(events.map((event) => event.action).sort()).toEqual([
      "auth.login",
      "auth.logout",
      "auth.refresh",
    ]);
    for (const event of events) {
      expect(event.actorId).toBe(original.user.id);
      expect(event.ip).toBe(TEST_IP);
    }
    const serializedEvents = JSON.stringify(events);
    for (const secret of [
      password,
      original.accessToken,
      original.refreshToken,
      next.refreshToken,
    ]) {
      expect(serializedEvents).not.toContain(secret);
    }
  });

  it.each(Role.options)("supports the %s contract role", async (role) => {
    const result = await login(role);
    expect(result.user.role).toBe(role);
    const response = await request({
      method: "GET",
      url: "/api/v1/auth/me",
      headers: { authorization: `Bearer ${result.accessToken}` },
    });
    expect(response.statusCode).toBe(200);
    expect(SessionResponse.parse(response.json()).user.role).toBe(role);
  });

  it("enforces the Redis request limit and returns an ApiError with retry information", async () => {
    if (!app) throw new Error("Application unavailable");
    const config = app.get(ConfigService);
    const previousLimit = config.getOrThrow<number>("RATE_LIMIT_AUTH_MAX");
    config.set("RATE_LIMIT_AUTH_MAX", 2);
    try {
      const responses = [];
      for (let index = 0; index < 3; index += 1) {
        responses.push(
          await request({
            method: "POST",
            url: "/api/v1/auth/login",
            remoteAddress: LIMIT_IP,
            payload: { username: "x", password: "short" },
          }),
        );
      }
      expect(responses.slice(0, 2).map((response) => response.statusCode)).toEqual([400, 400]);
      expectError(responses[2], 429, "RATE_LIMITED");
      expect(Number(responses[2].headers["retry-after"])).toBeGreaterThan(0);
    } finally {
      config.set("RATE_LIMIT_AUTH_MAX", previousLimit);
    }
  });
});
