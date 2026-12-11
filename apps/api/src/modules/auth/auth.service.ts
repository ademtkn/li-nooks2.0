import { createHash, randomUUID } from "node:crypto";
import {
  AuthUser,
  type LoginRequest,
  LoginResponse,
  Role,
  SessionResponse,
  Uuid,
} from "@linooks/contracts";
import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import type { UserRecord } from "../../database/schema";
import { AuditService } from "../audit/audit.service";
import { type AuthAccount, AuthRepo } from "./auth.repo";
import { PasswordService } from "./password.service";

export interface AuthPrincipal {
  user: AuthUser;
  sessionId: string;
  expiresAt: string;
}

interface TokenClaims {
  sub: string;
  sid: string;
  type: "access" | "refresh";
  exp: number;
  role?: Role;
}

export const hashToken = (token: string): string =>
  createHash("sha256").update(token).digest("hex");

@Injectable()
export class AuthService {
  constructor(
    private readonly repo: AuthRepo,
    private readonly passwords: PasswordService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly audit: AuditService,
  ) {}

  async login(input: LoginRequest, ip?: string): Promise<LoginResponse> {
    const user = await this.repo.findByUsername(input.username);
    const passwordMatches = await this.passwords.verify(input.password, user?.passwordHash);
    if (!user || !passwordMatches || user.status !== "active") {
      await this.audit.record({ action: "auth.login_failed", entity: "authentication", ip });
      throw new UnauthorizedException();
    }
    return this.loginVerifiedUser(user, ip);
  }

  /** Called only after a password or external identity has been verified by its owning service. */
  async loginVerifiedUser(user: AuthAccount, ip?: string): Promise<LoginResponse> {
    const id = randomUUID();
    const tokens = await this.issueTokens(user, id);
    if (
      !(await this.repo.createSession(
        {
          id,
          userId: user.id,
          tokenHash: hashToken(tokens.refreshToken),
          expiresAt: tokens.refreshExpiresAt,
        },
        ip,
      ))
    ) {
      throw new UnauthorizedException();
    }
    return LoginResponse.parse({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: this.toAuthUser(user),
    });
  }

  async refresh(refreshToken: string, ip?: string): Promise<LoginResponse> {
    const claims = await this.verifyToken(refreshToken, "refresh");
    const record = await this.repo.findActiveSession(claims.sid, claims.sub);
    if (!record || record.session.tokenHash !== hashToken(refreshToken))
      throw new UnauthorizedException();
    const tokens = await this.issueTokens(record.user, claims.sid);
    if (
      !(await this.repo.rotateSession(
        {
          id: claims.sid,
          userId: claims.sub,
          tokenHash: hashToken(tokens.refreshToken),
          expiresAt: tokens.refreshExpiresAt,
        },
        hashToken(refreshToken),
        ip,
      ))
    ) {
      throw new UnauthorizedException();
    }
    return LoginResponse.parse({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: this.toAuthUser(record.user),
    });
  }

  async authenticateAccess(token: string): Promise<AuthPrincipal> {
    const claims = await this.verifyToken(token, "access");
    const record = await this.repo.findActiveSession(claims.sid, claims.sub);
    if (!record) throw new UnauthorizedException();
    return {
      user: this.toAuthUser(record.user),
      sessionId: claims.sid,
      expiresAt: new Date(claims.exp * 1000).toISOString(),
    };
  }

  async logout(principal: AuthPrincipal, ip?: string): Promise<void> {
    await this.repo.revokeSession(principal.sessionId, principal.user.id, ip);
  }

  me(principal: AuthPrincipal): SessionResponse {
    return SessionResponse.parse({ user: principal.user, expiresAt: principal.expiresAt });
  }

  private toAuthUser(user: AuthAccount): AuthUser {
    return AuthUser.parse({
      id: user.id,
      role: user.role,
      name: user.displayName ?? user.username,
      email: user.email,
      locale: user.locale,
      ...(user.schoolId === undefined ? {} : { schoolId: user.schoolId }),
    });
  }

  private async issueTokens(user: UserRecord, sid: string) {
    const issuedAt = Math.floor(Date.now() / 1000);
    const refreshTtl = this.config.getOrThrow<number>("JWT_REFRESH_TTL_SECONDS");
    const shared = { sub: user.id, sid, iat: issuedAt };
    const options = {
      algorithm: "HS256" as const,
      issuer: this.config.getOrThrow<string>("JWT_ISSUER"),
      audience: this.config.getOrThrow<string>("JWT_AUDIENCE"),
    };
    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(
        { ...shared, type: "access", role: user.role, jti: randomUUID() },
        {
          ...options,
          secret: this.config.getOrThrow<string>("JWT_SECRET"),
          expiresIn: this.config.getOrThrow<number>("JWT_ACCESS_TTL_SECONDS"),
        },
      ),
      this.jwt.signAsync(
        { ...shared, type: "refresh", jti: randomUUID() },
        {
          ...options,
          secret: this.config.getOrThrow<string>("JWT_REFRESH_SECRET"),
          expiresIn: refreshTtl,
        },
      ),
    ]);
    return {
      accessToken,
      refreshToken,
      refreshExpiresAt: new Date((issuedAt + refreshTtl) * 1000),
    };
  }

  private async verifyToken(token: string, type: TokenClaims["type"]): Promise<TokenClaims> {
    try {
      const claims = await this.jwt.verifyAsync<TokenClaims>(token, {
        secret: this.config.getOrThrow<string>(
          type === "access" ? "JWT_SECRET" : "JWT_REFRESH_SECRET",
        ),
        algorithms: ["HS256"],
        issuer: this.config.getOrThrow<string>("JWT_ISSUER"),
        audience: this.config.getOrThrow<string>("JWT_AUDIENCE"),
      });
      if (
        !claims ||
        claims.type !== type ||
        !Uuid.safeParse(claims.sub).success ||
        !Uuid.safeParse(claims.sid).success ||
        !Number.isSafeInteger(claims.exp) ||
        claims.exp <= Math.floor(Date.now() / 1000) ||
        (type === "access" && !Role.safeParse(claims.role).success)
      )
        throw new Error("Invalid token claims");
      return claims;
    } catch {
      throw new UnauthorizedException();
    }
  }
}
