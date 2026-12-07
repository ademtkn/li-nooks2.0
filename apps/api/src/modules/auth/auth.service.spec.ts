import { createHash } from "node:crypto";
import { LoginResponse, SessionResponse, Uuid } from "@linooks/contracts";
import { UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import type { RefreshTokenRecord, UserRecord } from "../../database/schema";
import type { AuditService } from "../audit/audit.service";
import type { AuthRepo } from "./auth.repo";
import { type AuthPrincipal, AuthService } from "./auth.service";
import type { PasswordService } from "./password.service";

describe("AuthService", () => {
  const user: UserRecord = {
    id: "00000000-0000-4000-8000-000000000001",
    username: "synthetic-parent",
    email: "synthetic-parent@example.test",
    passwordHash: "$argon2id$synthetic-hash-for-mocked-verifier",
    role: "parent",
    locale: "ky",
    status: "active",
    lastLoginAt: null,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-01T00:00:00.000Z"),
  };
  const credentials = { username: user.username, password: "synthetic-password" };
  const settings = {
    JWT_SECRET: "synthetic-access-secret-for-isolated-tests-only",
    JWT_REFRESH_SECRET: "synthetic-refresh-secret-for-isolated-tests-only",
    JWT_ISSUER: "linooks-unit-test",
    JWT_AUDIENCE: "linooks-test-clients",
    JWT_ACCESS_TTL_SECONDS: 900,
    JWT_REFRESH_TTL_SECONDS: 2_592_000,
  };
  const sid = "00000000-0000-4000-8000-000000000002";
  const digest = (token: string) => createHash("sha256").update(token).digest("hex");
  let service: AuthService;
  let jwt: JwtService;
  let repo: jest.Mocked<
    Pick<
      AuthRepo,
      "findByUsername" | "findActiveSession" | "createSession" | "rotateSession" | "revokeSession"
    >
  >;
  let passwords: jest.Mocked<Pick<PasswordService, "verify">>;
  let audit: jest.Mocked<Pick<AuditService, "record">>;

  beforeEach(() => {
    repo = {
      findByUsername: jest.fn().mockResolvedValue(user),
      findActiveSession: jest.fn(),
      createSession: jest.fn().mockResolvedValue(true),
      rotateSession: jest.fn().mockResolvedValue(true),
      revokeSession: jest.fn().mockResolvedValue(undefined),
    };
    passwords = { verify: jest.fn().mockResolvedValue(true) };
    audit = { record: jest.fn().mockResolvedValue(undefined) };
    jwt = new JwtService();
    service = new AuthService(
      repo as unknown as AuthRepo,
      passwords as unknown as PasswordService,
      jwt,
      new ConfigService(settings),
      audit as unknown as AuditService,
    );
  });

  function session(token: string, sessionId = sid): RefreshTokenRecord {
    return {
      id: sessionId,
      userId: user.id,
      tokenHash: digest(token),
      expiresAt: new Date(Date.now() + 86_400_000),
      revokedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  async function signedClaims(
    type: "access" | "refresh",
    overrides: Record<string, unknown> = {},
    secret = type === "access" ? settings.JWT_SECRET : settings.JWT_REFRESH_SECRET,
  ) {
    const claims: Record<string, unknown> = {
      sub: user.id,
      sid,
      type,
      ...(type === "access" ? { role: user.role } : {}),
      exp: Math.floor(Date.now() / 1000) + 300,
      ...overrides,
    };
    for (const key of Object.keys(claims)) {
      if (claims[key] === undefined) delete claims[key];
    }
    return jwt.signAsync(claims, {
      algorithm: "HS256",
      secret,
      issuer: settings.JWT_ISSUER,
      audience: settings.JWT_AUDIENCE,
    });
  }

  it("signs separate access and refresh JWTs and persists only the refresh digest", async () => {
    const result = await service.login(credentials, "127.0.0.1");
    expect(LoginResponse.safeParse(result).success).toBe(true);
    expect(passwords.verify).toHaveBeenCalledWith(credentials.password, user.passwordHash);
    const access = await jwt.verifyAsync(result.accessToken, {
      secret: settings.JWT_SECRET,
      issuer: settings.JWT_ISSUER,
      audience: settings.JWT_AUDIENCE,
      algorithms: ["HS256"],
    });
    const refresh = await jwt.verifyAsync(result.refreshToken, {
      secret: settings.JWT_REFRESH_SECRET,
      issuer: settings.JWT_ISSUER,
      audience: settings.JWT_AUDIENCE,
      algorithms: ["HS256"],
    });
    expect(access).toMatchObject({ sub: user.id, role: "parent", type: "access" });
    expect(refresh).toMatchObject({ sub: user.id, type: "refresh", sid: access.sid });
    expect(refresh.role).toBeUndefined();
    expect(Uuid.safeParse(access.sid).success).toBe(true);
    expect(access.exp - access.iat).toBe(settings.JWT_ACCESS_TTL_SECONDS);
    expect(refresh.exp - refresh.iat).toBe(settings.JWT_REFRESH_TTL_SECONDS);
    expect(repo.createSession).toHaveBeenCalledWith(
      {
        id: access.sid,
        userId: user.id,
        tokenHash: digest(result.refreshToken),
        expiresAt: new Date(refresh.exp * 1000),
      },
      "127.0.0.1",
    );
    expect(JSON.stringify(repo.createSession.mock.calls)).not.toContain(result.refreshToken);
    expect(JSON.stringify(result.user)).not.toContain("passwordHash");
    expect(result.user).toEqual({
      id: user.id,
      role: "parent",
      name: user.username,
      email: user.email,
      locale: "ky",
    });
  });

  it.each(["missing", "inactive", "wrong-password"])(
    "rejects %s credentials identically and audits without credentials",
    async (scenario) => {
      repo.findByUsername.mockResolvedValue(
        scenario === "missing"
          ? undefined
          : { ...user, status: scenario === "inactive" ? "inactive" : "active" },
      );
      passwords.verify.mockResolvedValue(scenario !== "wrong-password");
      await expect(service.login(credentials, "127.0.0.1")).rejects.toEqual(
        new UnauthorizedException(),
      );
      expect(passwords.verify).toHaveBeenCalledWith(
        credentials.password,
        scenario === "missing" ? undefined : user.passwordHash,
      );
      expect(repo.createSession).not.toHaveBeenCalled();
      expect(audit.record).toHaveBeenCalledWith({
        action: "auth.login_failed",
        entity: "authentication",
        ip: "127.0.0.1",
      });
      expect(JSON.stringify(audit.record.mock.calls)).not.toContain(credentials.password);
      expect(JSON.stringify(audit.record.mock.calls)).not.toContain(credentials.username);
    },
  );

  it("does not return tokens when session creation loses an active-user check", async () => {
    repo.createSession.mockResolvedValue(false);
    await expect(service.login(credentials)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it("rotates a refresh token once and rejects its previous digest on reuse", async () => {
    const oldToken = await signedClaims("refresh");
    const activeSession = session(oldToken);
    repo.findActiveSession.mockResolvedValue({ user, session: activeSession });
    const result = await service.refresh(oldToken, "127.0.0.1");
    expect(result.refreshToken).not.toBe(oldToken);
    expect(LoginResponse.safeParse(result).success).toBe(true);
    expect(repo.rotateSession).toHaveBeenCalledWith(
      expect.objectContaining({ id: sid, userId: user.id, tokenHash: digest(result.refreshToken) }),
      digest(oldToken),
      "127.0.0.1",
    );
    repo.findActiveSession.mockResolvedValue({
      user,
      session: { ...activeSession, tokenHash: digest(result.refreshToken) },
    });
    await expect(service.refresh(oldToken)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(repo.rotateSession).toHaveBeenCalledTimes(1);
  });

  it("rejects a simultaneous refresh if the repository denies rotation", async () => {
    const token = await signedClaims("refresh");
    repo.findActiveSession.mockResolvedValue({ user, session: session(token) });
    repo.rotateSession.mockResolvedValue(false);
    await expect(service.refresh(token)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it("rejects a refresh token whose session has expired or been revoked", async () => {
    const token = await signedClaims("refresh");
    repo.findActiveSession.mockResolvedValue(undefined);
    await expect(service.refresh(token)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(repo.rotateSession).not.toHaveBeenCalled();
  });

  it("rejects a signed refresh token that is absent from the current digest", async () => {
    const token = await signedClaims("refresh");
    repo.findActiveSession.mockResolvedValue({ user, session: session("another-token") });
    await expect(service.refresh(token)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(repo.rotateSession).not.toHaveBeenCalled();
  });

  it("authenticates from the current database user instead of trusting a stale JWT role", async () => {
    const token = await signedClaims("access", { role: "admin" });
    repo.findActiveSession.mockResolvedValue({ user, session: session("refresh-token") });
    const principal = await service.authenticateAccess(token);
    expect(principal.user.role).toBe("parent");
    expect(principal.sessionId).toBe(sid);
    expect(principal.expiresAt).toBe(new Date(jwt.decode(token).exp * 1000).toISOString());
    expect(repo.findActiveSession).toHaveBeenCalledWith(sid, user.id);
  });

  it("rejects access when the backing session or active user no longer exists", async () => {
    const token = await signedClaims("access");
    repo.findActiveSession.mockResolvedValue(undefined);
    await expect(service.authenticateAccess(token)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it.each([
    ["expired", { exp: Math.floor(Date.now() / 1000) - 10 }],
    ["missing expiry", { exp: undefined }],
    ["fractional expiry", { exp: Math.floor(Date.now() / 1000) + 100.5 }],
    ["wrong token type", { type: "refresh" }],
    ["invalid subject", { sub: "invalid-user-id" }],
    ["invalid session", { sid: "invalid-session-id" }],
    ["missing role", { role: undefined }],
    ["unsupported role", { role: "kid" }],
  ])("rejects access claims with %s", async (_label, overrides) => {
    const token = await signedClaims("access", overrides);
    await expect(service.authenticateAccess(token)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(repo.findActiveSession).not.toHaveBeenCalled();
  });

  it.each(["", "not.a.valid-jwt", "synthetic-token"])(
    "rejects malformed token %s",
    async (token) => {
      await expect(service.authenticateAccess(token)).rejects.toBeInstanceOf(UnauthorizedException);
      await expect(service.refresh(token)).rejects.toBeInstanceOf(UnauthorizedException);
      expect(repo.findActiveSession).not.toHaveBeenCalled();
    },
  );

  it("rejects JWTs signed with another secret", async () => {
    const token = await signedClaims("access", {}, "synthetic-untrusted-secret");
    await expect(service.authenticateAccess(token)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(repo.findActiveSession).not.toHaveBeenCalled();
  });

  it("rejects JWTs using an algorithm outside the HS256 allowlist", async () => {
    const token = await jwt.signAsync(
      { sub: user.id, sid, type: "access", role: user.role },
      {
        secret: settings.JWT_SECRET,
        algorithm: "HS384",
        issuer: settings.JWT_ISSUER,
        audience: settings.JWT_AUDIENCE,
        expiresIn: 300,
      },
    );
    await expect(service.authenticateAccess(token)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(repo.findActiveSession).not.toHaveBeenCalled();
  });

  it.each([
    { issuer: "untrusted-issuer", audience: settings.JWT_AUDIENCE },
    { issuer: settings.JWT_ISSUER, audience: "another-audience" },
  ])("rejects issuer/audience mismatch %j", async (options) => {
    const token = await jwt.signAsync(
      { sub: user.id, sid, type: "access", role: user.role },
      {
        ...options,
        secret: settings.JWT_SECRET,
        algorithm: "HS256",
        expiresIn: 300,
      },
    );
    await expect(service.authenticateAccess(token)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it("rejects an access-typed token even when signed using the refresh key", async () => {
    const token = await signedClaims("refresh", { type: "access" });
    await expect(service.refresh(token)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(repo.findActiveSession).not.toHaveBeenCalled();
  });

  it("revokes the authenticated session on logout", async () => {
    const principal: AuthPrincipal = {
      user: {
        id: user.id,
        role: user.role,
        name: user.username,
        email: user.email,
        locale: user.locale,
      },
      sessionId: sid,
      expiresAt: new Date(Date.now() + 900_000).toISOString(),
    };
    await expect(service.logout(principal, "127.0.0.1")).resolves.toBeUndefined();
    expect(repo.revokeSession).toHaveBeenCalledWith(sid, user.id, "127.0.0.1");
  });

  it("returns only the session contract from me", () => {
    const principal: AuthPrincipal = {
      user: {
        id: user.id,
        role: user.role,
        name: user.username,
        email: user.email,
        locale: user.locale,
      },
      sessionId: sid,
      expiresAt: new Date(Date.now() + 900_000).toISOString(),
    };
    const result = service.me(principal);
    expect(SessionResponse.safeParse(result).success).toBe(true);
    expect(result).toEqual({ user: principal.user, expiresAt: principal.expiresAt });
    expect(result).not.toHaveProperty("sessionId");
    expect(result.user).not.toHaveProperty("passwordHash");
    expect(result).not.toHaveProperty("refreshToken");
  });
});
