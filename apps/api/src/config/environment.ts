type Environment = Record<string, unknown>;

function requiredString(config: Environment, key: string): string {
  const value = config[key];
  if (typeof value !== "string" || !value.trim() || /CHANGE_ME/i.test(value)) {
    throw new Error(`${key} must be configured`);
  }
  return value;
}

function connectionUrl(config: Environment, key: string, protocols: string[]): string {
  const value = requiredString(config, key);
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${key} must be a valid connection URL`);
  }
  if (!protocols.includes(url.protocol) || !url.hostname) {
    throw new Error(`${key} has an unsupported connection protocol`);
  }
  return value;
}

function positiveInteger(config: Environment, key: string, fallback: number, max: number): number {
  const value = config[key] ?? fallback;
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 1 || number > max) {
    throw new Error(`${key} must be an integer between 1 and ${max}`);
  }
  return number;
}

function durationSeconds(value: unknown, key: string, min: number, max: number): number {
  const match = typeof value === "string" ? /^(\d+)(s|m|h|d)$/.exec(value) : null;
  if (!match) throw new Error(`${key} must use seconds, minutes, hours or days (e.g. 15m)`);
  const units: Record<string, number> = { s: 1, m: 60, h: 3_600, d: 86_400 };
  const seconds = Number(match[1]) * units[match[2]];
  if (!Number.isSafeInteger(seconds) || seconds < min || seconds > max) {
    throw new Error(`${key} must be between ${min} and ${max} seconds`);
  }
  return seconds;
}

function stubFlag(config: Environment, key: string): string {
  const value = config[key] ?? "false";
  if (value !== "true" && value !== "false") throw new Error(`${key} must be true or false`);
  if (value === "true" && config.NODE_ENV === "production")
    throw new Error(`${key} is disabled in production`);
  return value;
}

/** Reject incomplete credentials before opening database or Redis connections. */
export function validateEnvironment(config: Environment): Environment {
  const accessSecret = requiredString(config, "JWT_SECRET");
  const refreshSecret = requiredString(config, "JWT_REFRESH_SECRET");
  if (accessSecret.length < 64 || refreshSecret.length < 64) {
    throw new Error("JWT secrets must each contain at least 64 characters");
  }
  if (accessSecret === refreshSecret) {
    throw new Error("Access and refresh JWT secrets must be different");
  }
  const mediaSecret = requiredString(config, "MEDIA_SIGNING_SECRET");
  if (mediaSecret.length < 64 || mediaSecret === accessSecret || mediaSecret === refreshSecret) {
    throw new Error(
      "MEDIA_SIGNING_SECRET must contain at least 64 characters and differ from JWT secrets",
    );
  }
  const storage = config.MEDIA_STORAGE ?? "local";
  if (storage !== "local" && storage !== "s3") throw new Error("MEDIA_STORAGE must be local or s3");
  if (storage === "s3") {
    requiredString(config, "S3_BUCKET");
    requiredString(config, "S3_REGION");
  }
  const port = positiveInteger(config, "PORT", 3_001, 65_535);
  const mediaBase = connectionUrl(
    { MEDIA_BASE_URL: config.MEDIA_BASE_URL ?? `http://localhost:${port}/api/v1/media` },
    "MEDIA_BASE_URL",
    ["http:", "https:"],
  );
  const mediaUrl = new URL(mediaBase);
  if (
    mediaUrl.username ||
    mediaUrl.password ||
    mediaUrl.search ||
    mediaUrl.hash ||
    (config.NODE_ENV === "production" && mediaUrl.protocol !== "https:")
  )
    throw new Error("MEDIA_BASE_URL must be a clean private gateway URL (HTTPS in production)");
  const paymentStub = stubFlag(config, "PAYMENT_STUB_ENABLED");
  const ttsStub = stubFlag(config, "TTS_STUB_ENABLED");
  if (paymentStub === "true") {
    const paymentSecret = requiredString(config, "PAYMENT_STUB_SECRET");
    if (
      paymentSecret.length < 64 ||
      [accessSecret, refreshSecret, mediaSecret].includes(paymentSecret)
    )
      throw new Error(
        "PAYMENT_STUB_SECRET must contain at least 64 characters and be a separate key",
      );
  }
  const queuePrefix = config.JOB_QUEUE_PREFIX ?? "linooks";
  if (typeof queuePrefix !== "string" || !/^[a-zA-Z0-9_-]{1,80}$/.test(queuePrefix))
    throw new Error("JOB_QUEUE_PREFIX must be an alphanumeric queue namespace");

  return {
    ...config,
    JOB_QUEUE_PREFIX: queuePrefix,
    PAYMENT_STUB_ENABLED: paymentStub,
    TTS_STUB_ENABLED: ttsStub,
    DATABASE_URL: connectionUrl(config, "DATABASE_URL", ["postgres:", "postgresql:"]),
    REDIS_URL: connectionUrl(config, "REDIS_URL", ["redis:", "rediss:"]),
    PORT: port,
    MEDIA_STORAGE: storage,
    MEDIA_SIGNING_SECRET: mediaSecret,
    MEDIA_BASE_URL: mediaBase,
    MEDIA_URL_TTL_SECONDS: positiveInteger(config, "MEDIA_URL_TTL_SECONDS", 300, 900),
    JWT_SECRET: accessSecret,
    JWT_REFRESH_SECRET: refreshSecret,
    JWT_ACCESS_TTL_SECONDS: durationSeconds(config.JWT_EXPIRES ?? "900s", "JWT_EXPIRES", 60, 3_600),
    JWT_REFRESH_TTL_SECONDS: durationSeconds(
      config.REFRESH_EXPIRES ?? "30d",
      "REFRESH_EXPIRES",
      3_600,
      90 * 86_400,
    ),
    JWT_ISSUER: requiredString({ JWT_ISSUER: config.JWT_ISSUER ?? "linooks-api" }, "JWT_ISSUER"),
    JWT_AUDIENCE: requiredString(
      { JWT_AUDIENCE: config.JWT_AUDIENCE ?? "linooks-clients" },
      "JWT_AUDIENCE",
    ),
    RATE_LIMIT_AUTH_MAX: positiveInteger(config, "RATE_LIMIT_AUTH_MAX", 10, 10_000),
    RATE_LIMIT_MAX: positiveInteger(config, "RATE_LIMIT_MAX", 120, 100_000),
    RATE_LIMIT_WINDOW_SECONDS: positiveInteger(config, "RATE_LIMIT_WINDOW_SECONDS", 60, 3_600),
  };
}
