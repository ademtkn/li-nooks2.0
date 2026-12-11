import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { AuditModule } from "../audit/audit.module";
import { AuthController } from "./auth.controller";
import { AuthRepo } from "./auth.repo";
import { AuthService } from "./auth.service";
import { OAUTH_FETCH, OAuthVerifier } from "./oauth-verifier.service";
import { OAuthController } from "./oauth.controller";
import { OAuthRepo } from "./oauth.repo";
import { OAuthService } from "./oauth.service";
import { PasswordService } from "./password.service";

@Module({
  imports: [JwtModule.register({}), AuditModule],
  controllers: [AuthController, OAuthController],
  providers: [
    AuthRepo,
    AuthService,
    PasswordService,
    OAuthService,
    OAuthRepo,
    OAuthVerifier,
    { provide: OAUTH_FETCH, useValue: (...args: Parameters<typeof fetch>) => fetch(...args) },
  ],
  exports: [AuthService],
})
export class AuthModule {}
