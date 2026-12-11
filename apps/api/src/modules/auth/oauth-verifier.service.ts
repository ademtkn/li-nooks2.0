import { type JsonWebKey, createPublicKey, verify } from "node:crypto";
import type { OAuthProvider } from "@linooks/contracts";
import {
  Inject,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

export const OAUTH_FETCH = Symbol("OAUTH_FETCH");
export type VerifiedIdentity = {
  provider: OAuthProvider;
  subject: string;
  email: string | null;
  name: string | null;
  nonce: string | null;
};
type Claims = Record<string, unknown>;
type AppleKey = JsonWebKey & { kid?: string; alg?: string; use?: string };

/** External tokens are accepted only after provider verification and local claim checks. */
@Injectable()
export class OAuthVerifier {
  private appleKeys: { keys: AppleKey[]; until: number } | null = null;
  private appleFlight?: Promise<AppleKey[]>;
  constructor(
    @Inject(ConfigService) private readonly config: ConfigService,
    @Inject(OAUTH_FETCH) private readonly fetcher: typeof fetch,
  ) {}

  clientId(provider: OAuthProvider) {
    const client = this.config
      .get<string>(provider === "google" ? "GOOGLE_CLIENT_ID" : "APPLE_CLIENT_ID")
      ?.trim();
    if (!client || client.length > 300 || /CHANGE_ME|\s/.test(client))
      throw new ServiceUnavailableException("Identity provider unavailable");
    return client;
  }

  private async json(url: string, init?: RequestInit): Promise<Claims> {
    let response: Response;
    try {
      response = await this.fetcher(url, {
        ...init,
        redirect: "error",
        signal: AbortSignal.timeout(5000),
        headers: { Accept: "application/json", ...init?.headers },
      });
    } catch {
      throw new ServiceUnavailableException("Identity verification unavailable");
    }
    if (response.status === 429 || response.status >= 500)
      throw new ServiceUnavailableException("Identity verification unavailable");
    if (!response.ok) throw new UnauthorizedException();
    const text = await response.text();
    if (text.length > 256000) throw new UnauthorizedException();
    try {
      const value: unknown = JSON.parse(text);
      if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error();
      return value as Claims;
    } catch {
      throw new UnauthorizedException();
    }
  }

  private claims(provider: OAuthProvider, value: Claims, expectedNonce?: string): VerifiedIdentity {
    const client = this.clientId(provider);
    const allowedIssuer =
      provider === "google"
        ? ["https://accounts.google.com", "accounts.google.com"]
        : ["https://appleid.apple.com"];
    const now = Math.floor(Date.now() / 1000);
    const expiration =
      typeof value.exp === "string" && /^\d+$/.test(value.exp) ? Number(value.exp) : value.exp;
    const issued =
      typeof value.iat === "string" && /^\d+$/.test(value.iat) ? Number(value.iat) : value.iat;
    if (
      !allowedIssuer.includes(String(value.iss)) ||
      value.aud !== client ||
      typeof value.sub !== "string" ||
      !value.sub ||
      value.sub.length > 255 ||
      !Number.isSafeInteger(expiration) ||
      Number(expiration) <= now ||
      !Number.isSafeInteger(issued) ||
      Number(issued) > now + 60 ||
      Number(issued) < now - 86400 ||
      (value.nbf !== undefined &&
        (!Number.isSafeInteger(value.nbf) || Number(value.nbf) > now + 60)) ||
      (value.azp !== undefined && value.azp !== client)
    )
      throw new UnauthorizedException();
    if (expectedNonce && value.nonce !== expectedNonce) throw new UnauthorizedException();
    const email = typeof value.email === "string" ? value.email.trim().toLowerCase() : null;
    if (email && value.email_verified !== true && value.email_verified !== "true")
      throw new UnauthorizedException();
    return {
      provider,
      subject: value.sub,
      email,
      name: typeof value.name === "string" ? value.name.slice(0, 120) : null,
      nonce: typeof value.nonce === "string" ? value.nonce : null,
    };
  }

  private async keys(force = false) {
    if (!force && this.appleKeys && this.appleKeys.until > Date.now()) return this.appleKeys.keys;
    if (this.appleFlight) return this.appleFlight;
    const flight = (async () => {
      const data = await this.json("https://appleid.apple.com/auth/keys");
      if (!Array.isArray(data.keys) || !data.keys.length || data.keys.length > 30)
        throw new UnauthorizedException();
      const keys = data.keys as AppleKey[];
      this.appleKeys = { keys, until: Date.now() + 3600000 };
      return keys;
    })();
    this.appleFlight = flight;
    try {
      return await flight;
    } finally {
      if (this.appleFlight === flight) this.appleFlight = undefined;
    }
  }

  async verify(
    provider: OAuthProvider,
    token: string,
    expectedNonce?: string,
  ): Promise<VerifiedIdentity> {
    this.clientId(provider);
    if (typeof token !== "string" || token.length < 10 || token.length > 12000)
      throw new UnauthorizedException();
    if (provider === "google") {
      const claims = await this.json("https://oauth2.googleapis.com/tokeninfo", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ id_token: token }),
      });
      return this.claims(provider, claims, expectedNonce);
    }
    const parts = token.split(".");
    if (parts.length !== 3 || parts.some((part) => !/^[A-Za-z0-9_-]+$/.test(part)))
      throw new UnauthorizedException();
    let header: Claims;
    let payload: Claims;
    try {
      header = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8"));
      payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    } catch {
      throw new UnauthorizedException();
    }
    if (
      !header ||
      typeof header !== "object" ||
      header.alg !== "RS256" ||
      typeof header.kid !== "string" ||
      !/^[A-Za-z0-9_-]{1,128}$/.test(header.kid) ||
      !payload ||
      typeof payload !== "object" ||
      Array.isArray(payload)
    )
      throw new UnauthorizedException();
    let keys = await this.keys();
    let jwk = keys.find((key) => key.kid === header.kid);
    if (!jwk) {
      keys = await this.keys(true);
      jwk = keys.find((key) => key.kid === header.kid);
    }
    if (
      !jwk ||
      jwk.kty !== "RSA" ||
      (jwk.alg && jwk.alg !== "RS256") ||
      (jwk.use && jwk.use !== "sig")
    )
      throw new UnauthorizedException();
    try {
      const key = createPublicKey({ key: jwk, format: "jwk" });
      const bits = key.asymmetricKeyDetails?.modulusLength ?? 0;
      if (
        bits < 2048 ||
        bits > 4096 ||
        !verify(
          "RSA-SHA256",
          Buffer.from(`${parts[0]}.${parts[1]}`),
          key,
          Buffer.from(parts[2], "base64url"),
        )
      )
        throw new Error();
    } catch {
      throw new UnauthorizedException();
    }
    return this.claims(provider, payload, expectedNonce);
  }
}
