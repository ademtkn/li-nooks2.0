import { type KeyObject, generateKeyPairSync, sign } from "node:crypto";
import { ServiceUnavailableException, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { OAuthVerifier } from "./oauth-verifier.service";

describe("OAuthVerifier (synthetic provider responses and signed Apple JWTs)", () => {
  const now = 1_797_000_000;
  const settings = {
    GOOGLE_CLIENT_ID: "synthetic-google-client",
    APPLE_CLIENT_ID: "test.linooks.apple",
  };
  let privateKey: KeyObject;
  let jwk: Record<string, unknown>;
  let fetcher: jest.Mock<Promise<Response>, Parameters<typeof fetch>>;
  let service: OAuthVerifier;
  const claims = (overrides: Record<string, unknown> = {}) => ({
    iss: "https://accounts.google.com",
    aud: settings.GOOGLE_CLIENT_ID,
    sub: "synthetic-subject",
    exp: now + 300,
    iat: now - 30,
    nonce: "synthetic-nonce",
    email: " Family@Example.test ",
    email_verified: true,
    name: "Synthetic family",
    ...overrides,
  });
  function apple(
    overrides: Record<string, unknown> = {},
    header: Record<string, unknown> = {},
    key = privateKey,
  ) {
    const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const head = encode({ alg: "RS256", kid: "synthetic-key", ...header });
    const body = encode(
      claims({ iss: "https://appleid.apple.com", aud: settings.APPLE_CLIENT_ID, ...overrides }),
    );
    const signature = sign("RSA-SHA256", Buffer.from(`${head}.${body}`), key).toString("base64url");
    return `${head}.${body}.${signature}`;
  }
  beforeAll(() => {
    const pair = generateKeyPairSync("rsa", { modulusLength: 2048 });
    privateKey = pair.privateKey;
    jwk = {
      ...pair.publicKey.export({ format: "jwk" }),
      kid: "synthetic-key",
      alg: "RS256",
      use: "sig",
    };
  });
  beforeEach(() => {
    jest.spyOn(Date, "now").mockReturnValue(now * 1000);
    fetcher = jest.fn().mockResolvedValue(new Response(JSON.stringify(claims())));
    service = new OAuthVerifier(new ConfigService(settings), fetcher);
  });
  afterEach(() => jest.restoreAllMocks());

  it("verifies Google through the fixed POST endpoint, normalizes verified email and binds nonce", async () => {
    const identity = await service.verify("google", "synthetic-id-token-value", "synthetic-nonce");
    expect(identity).toEqual({
      provider: "google",
      subject: "synthetic-subject",
      email: "family@example.test",
      name: "Synthetic family",
      nonce: "synthetic-nonce",
    });
    expect(fetcher).toHaveBeenCalledTimes(1);
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe("https://oauth2.googleapis.com/tokeninfo");
    expect(init).toMatchObject({ method: "POST", redirect: "error" });
    expect(String(init?.body)).toBe("id_token=synthetic-id-token-value");
    expect(String(url)).not.toContain("synthetic-id-token");
  });
  it.each([
    ["issuer", { iss: "https://untrusted.example" }],
    ["audience", { aud: "another-client" }],
    ["expired token", { exp: now }],
    ["missing expiry", { exp: undefined }],
    ["future issued-at", { iat: now + 61 }],
    ["old issued-at", { iat: now - 86401 }],
    ["future not-before", { nbf: now + 61 }],
    ["authorized-party mismatch", { azp: "another-client" }],
    ["nonce", { nonce: "another-nonce" }],
    ["unverified email", { email_verified: false }],
    ["string false email", { email_verified: "false" }],
    ["empty subject", { sub: "" }],
  ])("rejects Google %s claims before issuing an identity", async (_label, overrides) => {
    fetcher.mockResolvedValue(new Response(JSON.stringify(claims(overrides))));
    await expect(
      service.verify("google", "synthetic-id-token-value", "synthetic-nonce"),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
  it("accepts provider numeric date strings and true-string email verification", async () => {
    fetcher.mockResolvedValue(
      new Response(
        JSON.stringify(
          claims({ exp: String(now + 300), iat: String(now - 20), email_verified: "true" }),
        ),
      ),
    );
    await expect(service.verify("google", "synthetic-id-token-value")).resolves.toMatchObject({
      email: "family@example.test",
    });
  });
  it.each([429, 503])(
    "keeps provider %s unavailable separate from an invalid identity",
    async (status) => {
      fetcher.mockResolvedValue(new Response("{}", { status }));
      await expect(service.verify("google", "synthetic-id-token-value")).rejects.toBeInstanceOf(
        ServiceUnavailableException,
      );
    },
  );
  it("fails closed for a network error, invalid provider JSON and a missing configured client", async () => {
    fetcher.mockRejectedValueOnce(new TypeError("synthetic offline"));
    await expect(service.verify("google", "synthetic-id-token-value")).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    fetcher.mockResolvedValueOnce(new Response("invalid JSON"));
    await expect(service.verify("google", "synthetic-id-token-value")).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    const unconfigured = new OAuthVerifier(new ConfigService({}), fetcher);
    const calls = fetcher.mock.calls.length;
    await expect(unconfigured.verify("google", "synthetic-id-token-value")).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    expect(fetcher.mock.calls).toHaveLength(calls);
  });
  it("cryptographically verifies a 2048-bit Apple RS256 JWT and caches the fixed JWKS response", async () => {
    fetcher.mockImplementation(async () => new Response(JSON.stringify({ keys: [jwk] })));
    const token = apple({ email_verified: "true" });
    await expect(service.verify("apple", token, "synthetic-nonce")).resolves.toMatchObject({
      provider: "apple",
      email: "family@example.test",
    });
    await expect(service.verify("apple", token, "synthetic-nonce")).resolves.toMatchObject({
      subject: "synthetic-subject",
    });
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher.mock.calls[0][0]).toBe("https://appleid.apple.com/auth/keys");
    expect(fetcher.mock.calls[0][1]?.redirect).toBe("error");
  });
  it("rejects an Apple JWT whose signed payload was changed", async () => {
    fetcher.mockResolvedValue(new Response(JSON.stringify({ keys: [jwk] })));
    const parts = apple().split(".");
    parts[1] = Buffer.from(JSON.stringify({ ...claims(), sub: "attacker" })).toString("base64url");
    await expect(service.verify("apple", parts.join("."))).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
  it.each([
    ["issuer", { iss: "https://accounts.google.com" }],
    ["audience", { aud: "another-client" }],
    ["expiration", { exp: now - 1 }],
    ["nonce", { nonce: "wrong" }],
    ["email verification", { email_verified: false }],
  ])("rejects Apple %s even when its RSA signature is valid", async (_label, overrides) => {
    fetcher.mockResolvedValue(new Response(JSON.stringify({ keys: [jwk] })));
    await expect(
      service.verify("apple", apple(overrides), "synthetic-nonce"),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
  it.each(["HS256", "none", "RS512"])(
    "rejects Apple algorithm %s before fetching signing keys",
    async (alg) => {
      await expect(service.verify("apple", apple({}, { alg }))).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
      expect(fetcher).not.toHaveBeenCalled();
    },
  );
  it("rejects an unknown Apple key after one forced refresh", async () => {
    fetcher.mockImplementation(async () => new Response(JSON.stringify({ keys: [jwk] })));
    await expect(service.verify("apple", apple({}, { kid: "unknown-key" }))).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it("rejects a cryptographically correct Apple signature made with an undersized RSA key", async () => {
    const weak = generateKeyPairSync("rsa", { modulusLength: 1024 });
    const weakJwk = {
      ...weak.publicKey.export({ format: "jwk" }),
      kid: "synthetic-key",
      alg: "RS256",
      use: "sig",
    };
    fetcher.mockResolvedValue(new Response(JSON.stringify({ keys: [weakJwk] })));
    await expect(service.verify("apple", apple({}, {}, weak.privateKey))).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
