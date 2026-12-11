import {
  LoginResponse,
  OAuthLoginRequest,
  OAuthProvider,
  OAuthUrlRequest,
  OAuthUrlResponse,
} from "@linooks/contracts";
import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Inject,
  Param,
  Post,
  Query,
  Req,
} from "@nestjs/common";
import type { FastifyRequest } from "fastify";
import { requestLocale } from "../../common/request-locale";
import { ZodResponse } from "../../common/validation/zod-response.interceptor";
import { ZodValidationPipe } from "../../common/validation/zod-validation.pipe";
import { Public } from "./auth.decorators";
import { OAuthService } from "./oauth.service";

@Controller("auth/oauth")
@Public()
export class OAuthController {
  constructor(@Inject(OAuthService) private readonly oauth: OAuthService) {}
  @Get(":provider/url")
  @ZodResponse(OAuthUrlResponse)
  url(
    @Param("provider", new ZodValidationPipe(OAuthProvider)) provider: OAuthProvider,
    @Query(new ZodValidationPipe(OAuthUrlRequest.omit({ provider: true }))) input: Omit<
      OAuthUrlRequest,
      "provider"
    >,
  ) {
    return this.oauth.url(provider, input.redirectUri);
  }
  @Post(":provider")
  @HttpCode(200)
  @ZodResponse(LoginResponse)
  login(
    @Param("provider", new ZodValidationPipe(OAuthProvider)) provider: OAuthProvider,
    @Body(new ZodValidationPipe(OAuthLoginRequest)) input: OAuthLoginRequest,
    @Headers("x-oauth-state") state: unknown,
    @Req() request: FastifyRequest,
  ) {
    return this.oauth.login(
      provider,
      input,
      requestLocale(request.headers["accept-language"]),
      state,
      request.ip,
    );
  }
}
