import { validateEnvironment } from "./environment";

function configured(): Record<string, unknown> {
  return {
    DATABASE_URL: "postgres://synthetic:local-test-password@127.0.0.1:55432/linooks_test",
    REDIS_URL: "redis://127.0.0.1:56379",
    JWT_SECRET: "a".repeat(64),
    JWT_REFRESH_SECRET: "r".repeat(64),
    MEDIA_SIGNING_SECRET: "m".repeat(64),
  };
}

describe("validateEnvironment", () => {
  it("normalizes TTL and rate-limit defaults into numbers", () => {
    expect(validateEnvironment(configured())).toMatchObject({
      PORT: 3_001,
      JWT_ACCESS_TTL_SECONDS: 900,
      JWT_REFRESH_TTL_SECONDS: 30 * 86_400,
      JWT_ISSUER: "linooks-api",
      JWT_AUDIENCE: "linooks-clients",
      RATE_LIMIT_AUTH_MAX: 10,
      RATE_LIMIT_MAX: 120,
      RATE_LIMIT_WINDOW_SECONDS: 60,
    });
  });

  it("accepts explicit durations and Redis TLS", () => {
    expect(
      validateEnvironment({
        ...configured(),
        REDIS_URL: "rediss://cache.example.invalid:6380",
        JWT_EXPIRES: "15m",
        REFRESH_EXPIRES: "7d",
        PORT: "3100",
        RATE_LIMIT_AUTH_MAX: "5",
      }),
    ).toMatchObject({
      JWT_ACCESS_TTL_SECONDS: 900,
      JWT_REFRESH_TTL_SECONDS: 7 * 86_400,
      PORT: 3_100,
      RATE_LIMIT_AUTH_MAX: 5,
    });
  });

  it("keeps payment/TTS simulation opt-in, separate-keyed and unavailable in production", () => {
    expect(validateEnvironment(configured())).toMatchObject({
      PAYMENT_STUB_ENABLED: "false",
      TTS_STUB_ENABLED: "false",
      JOB_QUEUE_PREFIX: "linooks",
    });
    expect(() => validateEnvironment({ ...configured(), PAYMENT_STUB_ENABLED: "true" })).toThrow(
      "PAYMENT_STUB_SECRET",
    );
    expect(() =>
      validateEnvironment({
        ...configured(),
        PAYMENT_STUB_ENABLED: "true",
        PAYMENT_STUB_SECRET: "a".repeat(64),
      }),
    ).toThrow("separate key");
    for (const flag of ["PAYMENT_STUB_ENABLED", "TTS_STUB_ENABLED"]) {
      expect(() => validateEnvironment({ ...configured(), [flag]: "yes" })).toThrow(flag);
      expect(() =>
        validateEnvironment({
          ...configured(),
          NODE_ENV: "production",
          MEDIA_BASE_URL: "https://api.example.invalid/media",
          [flag]: "true",
        }),
      ).toThrow("disabled in production");
    }
    expect(() => validateEnvironment({ ...configured(), JOB_QUEUE_PREFIX: "other:queue" })).toThrow(
      "JOB_QUEUE_PREFIX",
    );
  });

  it.each([
    "DATABASE_URL",
    "REDIS_URL",
    "JWT_SECRET",
    "JWT_REFRESH_SECRET",
    "MEDIA_SIGNING_SECRET",
  ])("rejects an absent or placeholder %s without including its value in errors", (key) => {
    expect(() => validateEnvironment({ ...configured(), [key]: undefined })).toThrow(key);
    const marker = "CHANGE_ME_sensitive-placeholder";
    expect(() => validateEnvironment({ ...configured(), [key]: marker })).toThrow(key);
    try {
      validateEnvironment({ ...configured(), [key]: marker });
    } catch (error) {
      expect(String(error)).not.toContain(marker);
    }
  });

  it("requires strong separate access and refresh secrets", () => {
    expect(() => validateEnvironment({ ...configured(), JWT_SECRET: "short" })).toThrow(
      "at least 64",
    );
    expect(() =>
      validateEnvironment({ ...configured(), JWT_REFRESH_SECRET: "a".repeat(64) }),
    ).toThrow("must be different");
  });

  it("keeps media capabilities short-lived and separates their signing key", () => {
    expect(() =>
      validateEnvironment({ ...configured(), MEDIA_SIGNING_SECRET: "a".repeat(64) }),
    ).toThrow("MEDIA_SIGNING_SECRET");
    expect(() => validateEnvironment({ ...configured(), MEDIA_URL_TTL_SECONDS: "901" })).toThrow(
      "MEDIA_URL_TTL_SECONDS",
    );
    expect(() =>
      validateEnvironment({
        ...configured(),
        NODE_ENV: "production",
        MEDIA_BASE_URL: "http://api.example.invalid/api/v1/media",
      }),
    ).toThrow("MEDIA_BASE_URL");
    expect(() =>
      validateEnvironment({
        ...configured(),
        MEDIA_BASE_URL: "https://user:password@api.example.invalid/media",
      }),
    ).toThrow("MEDIA_BASE_URL");
    expect(() => validateEnvironment({ ...configured(), MEDIA_STORAGE: "s3" })).toThrow(
      "S3_BUCKET",
    );
  });

  it.each([
    ["DATABASE_URL", "https://example.invalid"],
    ["REDIS_URL", "postgres://127.0.0.1/db"],
    ["REDIS_URL", "invalid"],
    ["JWT_EXPIRES", "15"],
    ["JWT_EXPIRES", "0s"],
    ["JWT_EXPIRES", "2h"],
    ["REFRESH_EXPIRES", "365d"],
    ["PORT", "0"],
    ["RATE_LIMIT_MAX", "1.5"],
    ["RATE_LIMIT_AUTH_MAX", "NaN"],
    ["RATE_LIMIT_WINDOW_SECONDS", "-1"],
  ])("rejects invalid %s configuration", (key, value) => {
    expect(() => validateEnvironment({ ...configured(), [key]: value })).toThrow(key);
  });
});
