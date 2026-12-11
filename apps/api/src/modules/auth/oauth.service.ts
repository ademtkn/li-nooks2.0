import { createHash, randomBytes } from "node:crypto";
import {
  type Locale,
  type OAuthLoginRequest,
  type OAuthProvider,
  OAuthUrlResponse,
} from "@linooks/contracts";
import { BadRequestException, Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { RedisService } from "../../infrastructure/redis.service";
import { AuditService } from "../audit/audit.service";
import { AuthService } from "./auth.service";
import { OAuthVerifier } from "./oauth-verifier.service";
import { OAuthRepo } from "./oauth.repo";

type Flow = { provider: OAuthProvider; nonce: string };
@Injectable()
export class OAuthService {
  constructor(
    @Inject(OAuthVerifier) private readonly verifier: OAuthVerifier,
    @Inject(OAuthRepo) private readonly repo: OAuthRepo,
    @Inject(AuthService) private readonly auth: AuthService,
    @Inject(RedisService) private readonly redis: RedisService,
    @Inject(ConfigService) private readonly config: ConfigService,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}
  private flowKey(state: string) {
    return `linooks:oauth:${createHash("sha256").update(state).digest("hex")}`;
  }

  async url(provider: OAuthProvider, redirectUri: string) {
    const clientId = this.verifier.clientId(provider);
    const allowed = (this.config.get<string>("OAUTH_REDIRECT_URIS") ?? "")
      .split(",")
      .map((uri) => uri.trim())
      .filter(Boolean);
    if (!allowed.includes(redirectUri))
      throw new BadRequestException("Unregistered OAuth redirect");
    const redirect = new URL(redirectUri);
    if (
      redirect.username ||
      redirect.password ||
      redirect.hash ||
      (redirect.protocol !== "https:" &&
        !(
          provider === "google" &&
          redirect.protocol === "http:" &&
          ["localhost", "127.0.0.1"].includes(redirect.hostname)
        ))
    )
      throw new BadRequestException();
    const state = randomBytes(32).toString("hex");
    const nonce = randomBytes(32).toString("hex");
    await this.redis.client.set(
      this.flowKey(state),
      JSON.stringify({ provider, nonce } satisfies Flow),
      "EX",
      600,
      "NX",
    );
    const url = new URL(
      provider === "google"
        ? "https://accounts.google.com/o/oauth2/v2/auth"
        : "https://appleid.apple.com/auth/authorize",
    );
    url.search = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      scope: provider === "google" ? "openid email profile" : "email",
      response_type: provider === "google" ? "id_token" : "code id_token",
      response_mode: provider === "google" ? "fragment" : "form_post",
      state,
      nonce,
    }).toString();
    return OAuthUrlResponse.parse({ url: url.href });
  }

  async login(
    provider: OAuthProvider,
    input: OAuthLoginRequest,
    locale: Locale,
    state?: unknown,
    ip?: string,
  ) {
    if (provider !== input.provider) throw new BadRequestException();
    let flow: Flow | undefined;
    if (state !== undefined) {
      if (typeof state !== "string" || !/^[a-f0-9]{64}$/.test(state))
        throw new UnauthorizedException();
      const raw = await this.redis.client.get(this.flowKey(state));
      try {
        flow = raw ? (JSON.parse(raw) as Flow) : undefined;
      } catch {
        throw new UnauthorizedException();
      }
      if (!flow || flow.provider !== provider || typeof flow.nonce !== "string")
        throw new UnauthorizedException();
    }
    try {
      const identity = await this.verifier.verify(provider, input.idToken, flow?.nonce);
      if (flow && typeof state === "string") {
        // Consume only after verification, atomically: exactly one callback can issue a session.
        const consumed = await this.redis.client.getdel(this.flowKey(state));
        if (!consumed || (JSON.parse(consumed) as Flow).nonce !== flow.nonce)
          throw new UnauthorizedException();
      }
      const user = await this.repo.account(identity, locale, ip);
      return this.auth.loginVerifiedUser(user, ip);
    } catch (error) {
      await this.audit.record({
        action: "auth.oauth_failed",
        entity: "oauth",
        entityId: provider,
        ip,
      });
      throw error;
    }
  }
}
