import { LoginRequest, LoginResponse, RefreshRequest, SessionResponse } from "@linooks/contracts";
import { Body, Controller, Get, Header, HttpCode, HttpStatus, Post, Req } from "@nestjs/common";
import type { FastifyRequest } from "fastify";
import { ZodResponse } from "../../common/validation/zod-response.interceptor";
import { ZodValidationPipe } from "../../common/validation/zod-validation.pipe";
import { CurrentSession, Public } from "./auth.decorators";
import { type AuthPrincipal, AuthService } from "./auth.service";

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post("login")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "no-store")
  @ZodResponse(LoginResponse)
  login(
    @Body(new ZodValidationPipe(LoginRequest)) input: LoginRequest,
    @Req() request: FastifyRequest,
  ): Promise<LoginResponse> {
    return this.auth.login(input, request.ip);
  }

  @Public()
  @Post("refresh")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "no-store")
  @ZodResponse(LoginResponse)
  refresh(
    @Body(new ZodValidationPipe(RefreshRequest)) input: RefreshRequest,
    @Req() request: FastifyRequest,
  ): Promise<LoginResponse> {
    return this.auth.refresh(input.refreshToken, request.ip);
  }

  @Post("logout")
  @HttpCode(HttpStatus.NO_CONTENT)
  @Header("Cache-Control", "no-store")
  logout(
    @CurrentSession() principal: AuthPrincipal,
    @Req() request: FastifyRequest,
  ): Promise<void> {
    return this.auth.logout(principal, request.ip);
  }

  @Get("me")
  @Header("Cache-Control", "no-store")
  @ZodResponse(SessionResponse)
  me(@CurrentSession() principal: AuthPrincipal): SessionResponse {
    return this.auth.me(principal);
  }
}
