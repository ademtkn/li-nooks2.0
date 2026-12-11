import { createHash } from "node:crypto";
import { BadRequestException, ForbiddenException, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { RedisService } from "../../infrastructure/redis.service";
import type { AuditService } from "../audit/audit.service";
import type { AuthAccount } from "./auth.repo";
import type { AuthService } from "./auth.service";
import type { OAuthVerifier, VerifiedIdentity } from "./oauth-verifier.service";
import type { OAuthRepo } from "./oauth.repo";
import { OAuthService } from "./oauth.service";

describe("OAuthService state, nonce and session boundary", () => {
  const redirect = "http://localhost:3000/auth/callback";
  const appleRedirect = "https://app.example.test/auth/callback";
  const identity: VerifiedIdentity = {
    provider: "google",
    subject: "synthetic-subject",
    email: "family@example.test",
    name: "Synthetic family",
    nonce: null,
  };
  const user: AuthAccount = {
    id: "00000000-0000-4000-8000-000000000001",
    role: "parent",
    status: "active",
    username: "synthetic-family",
    email: identity.email,
    passwordHash: "synthetic-discarded-hash",
    locale: "en",
    lastLoginAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  const response = {
    accessToken: "synthetic-access",
    refreshToken: "synthetic-refresh",
    user: {
      id: user.id,
      role: "parent" as const,
      name: user.username,
      email: user.email,
      locale: "en" as const,
    },
  };
  const input = { provider: "google" as const, idToken: "synthetic-id-token" };
  let flows: Map<string, string>;
  let client: { get: jest.Mock; set: jest.Mock; getdel: jest.Mock };
  let verifier: jest.Mocked<Pick<OAuthVerifier, "clientId" | "verify">>;
  let repo: jest.Mocked<Pick<OAuthRepo, "account">>;
  let auth: jest.Mocked<Pick<AuthService, "loginVerifiedUser">>;
  let audit: jest.Mocked<Pick<AuditService, "record">>;
  let service: OAuthService;
  const key = (state: string) =>
    `linooks:oauth:${createHash("sha256").update(state).digest("hex")}`;
  beforeEach(() => {
    flows = new Map();
    client = {
      get: jest.fn(async (at: string) => flows.get(at) ?? null),
      set: jest.fn(async (at: string, value: string) => {
        flows.set(at, value);
        return "OK";
      }),
      getdel: jest.fn(async (at: string) => {
        const value = flows.get(at) ?? null;
        flows.delete(at);
        return value;
      }),
    };
    verifier = {
      clientId: jest.fn().mockReturnValue("synthetic-client"),
      verify: jest.fn().mockResolvedValue(identity),
    };
    repo = { account: jest.fn().mockResolvedValue(user) };
    auth = { loginVerifiedUser: jest.fn().mockResolvedValue(response) };
    audit = { record: jest.fn().mockResolvedValue(undefined) };
    service = new OAuthService(
      verifier as unknown as OAuthVerifier,
      repo as unknown as OAuthRepo,
      auth as unknown as AuthService,
      { client } as unknown as RedisService,
      new ConfigService({ OAUTH_REDIRECT_URIS: `${redirect},${appleRedirect}` }),
      audit as unknown as AuditService,
    );
  });

  it("generates unpredictable state and nonce, stores only a hashed state key with a 10-minute TTL", async () => {
    const first = new URL((await service.url("google", redirect)).url);
    const second = new URL((await service.url("google", redirect)).url);
    expect(first.origin + first.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(first.searchParams.get("redirect_uri")).toBe(redirect);
    expect(first.searchParams.get("client_id")).toBe("synthetic-client");
    expect(first.searchParams.get("response_type")).toBe("id_token");
    const state = first.searchParams.get("state") ?? "";
    const nonce = first.searchParams.get("nonce") ?? "";
    expect(state).toMatch(/^[a-f0-9]{64}$/);
    expect(nonce).toMatch(/^[a-f0-9]{64}$/);
    expect(state).not.toBe(nonce);
    expect(second.searchParams.get("state")).not.toBe(state);
    expect(client.set).toHaveBeenCalledWith(
      key(state),
      JSON.stringify({ provider: "google", nonce }),
      "EX",
      600,
      "NX",
    );
    expect([...flows.keys()]).not.toContain(state);
  });
  it("uses Apple's fixed HTTPS authorize endpoint and form_post callback", async () => {
    const url = new URL((await service.url("apple", appleRedirect)).url);
    expect(url.origin + url.pathname).toBe("https://appleid.apple.com/auth/authorize");
    expect(url.searchParams.get("response_mode")).toBe("form_post");
    await expect(service.url("apple", redirect)).rejects.toBeInstanceOf(BadRequestException);
  });
  it("rejects unregistered callback URLs before persisting a flow", async () => {
    await expect(service.url("google", "https://evil.example/callback")).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(client.set).not.toHaveBeenCalled();
  });
  it("lets a directly verified native token create a server session without a browser state", async () => {
    await expect(service.login("google", input, "ky", undefined, "198.51.100.1")).resolves.toBe(
      response,
    );
    expect(verifier.verify).toHaveBeenCalledWith("google", input.idToken, undefined);
    expect(repo.account).toHaveBeenCalledWith(identity, "ky", "198.51.100.1");
    expect(auth.loginVerifiedUser).toHaveBeenCalledWith(user, "198.51.100.1");
    expect(client.getdel).not.toHaveBeenCalled();
  });
  it("binds a callback to its stored nonce and consumes its state only after verification", async () => {
    const url = new URL((await service.url("google", redirect)).url);
    const state = url.searchParams.get("state") ?? "";
    const nonce = url.searchParams.get("nonce");
    await expect(service.login("google", input, "en", state)).resolves.toBe(response);
    expect(verifier.verify).toHaveBeenCalledWith("google", input.idToken, nonce);
    expect(flows.has(key(state))).toBe(false);
    await expect(service.login("google", input, "en", state)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(repo.account).toHaveBeenCalledTimes(1);
  });
  it("does not consume the flow or create an account when provider verification fails", async () => {
    const url = new URL((await service.url("google", redirect)).url);
    const state = url.searchParams.get("state") ?? "";
    verifier.verify.mockRejectedValue(new UnauthorizedException());
    await expect(
      service.login("google", input, "en", state, "198.51.100.1"),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(flows.has(key(state))).toBe(true);
    expect(repo.account).not.toHaveBeenCalled();
    expect(audit.record).toHaveBeenCalledWith({
      action: "auth.oauth_failed",
      entity: "oauth",
      entityId: "google",
      ip: "198.51.100.1",
    });
    expect(JSON.stringify(audit.record.mock.calls)).not.toContain(input.idToken);
    expect(JSON.stringify(audit.record.mock.calls)).not.toContain(identity.email);
  });
  it("allows exactly one session when the same verified callback arrives concurrently", async () => {
    const url = new URL((await service.url("google", redirect)).url);
    const state = url.searchParams.get("state") ?? "";
    const results = await Promise.allSettled([
      service.login("google", input, "en", state),
      service.login("google", input, "en", state),
    ]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((result) => result.status === "rejected")).toHaveLength(1);
    expect(repo.account).toHaveBeenCalledTimes(1);
    expect(auth.loginVerifiedUser).toHaveBeenCalledTimes(1);
  });
  it("rejects path/body provider mismatch without provider verification", async () => {
    await expect(service.login("apple", input, "en")).rejects.toBeInstanceOf(BadRequestException);
    expect(verifier.verify).not.toHaveBeenCalled();
    expect(repo.account).not.toHaveBeenCalled();
  });
  it.each(["bad-state", "a".repeat(64), ["a".repeat(64)]])(
    "rejects invalid, expired or non-scalar state %j",
    async (state) => {
      await expect(service.login("google", input, "en", state)).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
      expect(verifier.verify).not.toHaveBeenCalled();
    },
  );
  it("never issues a session if the identity repository rejects a disabled or existing protected account", async () => {
    repo.account.mockRejectedValue(new ForbiddenException());
    await expect(service.login("google", input, "ru")).rejects.toBeInstanceOf(ForbiddenException);
    expect(auth.loginVerifiedUser).not.toHaveBeenCalled();
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: "auth.oauth_failed" }),
    );
  });
});
