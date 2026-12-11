import {
  CheckoutSession,
  CreateSubscriptionRequest,
  type Pagination,
  PaymentWebhookEvent,
  Plan,
  RedeemCodeRequest,
  Subscription,
  UpgradeOptions,
  listResponse,
} from "@linooks/contracts";
import {
  Body,
  Controller,
  Get,
  Header,
  Headers,
  HttpCode,
  Inject,
  Param,
  Post,
  Query,
  Req,
} from "@nestjs/common";
import type { FastifyRequest } from "fastify";
import { PaginationPipe } from "../../common/validation/contract-query.pipe";
import { ZodResponse } from "../../common/validation/zod-response.interceptor";
import { ZodValidationPipe } from "../../common/validation/zod-validation.pipe";
import { CurrentSession, Public, Roles } from "../auth/auth.decorators";
import type { AuthPrincipal } from "../auth/auth.service";
import { SubscriptionsService } from "./subscriptions.service";

@Controller()
export class PlansController {
  constructor(@Inject(SubscriptionsService) private readonly subscriptions: SubscriptionsService) {}
  @Get("plans")
  @Public()
  @Header("Cache-Control", "no-store")
  @ZodResponse(listResponse(Plan))
  list(@Query(new PaginationPipe()) page: Pagination) {
    return this.subscriptions.list(page);
  }
}
@Controller("subscriptions")
@Roles("parent", "deputy")
export class SubscriptionsController {
  constructor(@Inject(SubscriptionsService) private readonly subscriptions: SubscriptionsService) {}
  @Get("me")
  @ZodResponse(Subscription)
  me(@CurrentSession() principal: AuthPrincipal) {
    return this.subscriptions.me(principal);
  }
  @Get("upgrade-options")
  @ZodResponse(UpgradeOptions)
  options(@CurrentSession() principal: AuthPrincipal) {
    return this.subscriptions.upgradeOptions(principal);
  }
  @Post("checkout")
  @ZodResponse(CheckoutSession)
  checkout(
    @Body(new ZodValidationPipe(CreateSubscriptionRequest)) input: CreateSubscriptionRequest,
    @CurrentSession() principal: AuthPrincipal,
    @Req() request: FastifyRequest,
  ) {
    return this.subscriptions.checkout(input, principal, request.ip);
  }
  @Post("redeem")
  @HttpCode(200)
  @ZodResponse(Subscription)
  redeem(
    @Body(new ZodValidationPipe(RedeemCodeRequest)) input: RedeemCodeRequest,
    @CurrentSession() principal: AuthPrincipal,
    @Req() request: FastifyRequest,
  ) {
    return this.subscriptions.redeem(input, principal, request.ip);
  }
}
@Controller("webhooks/payment")
@Public()
export class PaymentStubWebhookController {
  constructor(@Inject(SubscriptionsService) private readonly subscriptions: SubscriptionsService) {}
  @Post(":provider")
  @HttpCode(204)
  webhook(
    @Param("provider") provider: string,
    @Body(new ZodValidationPipe(PaymentWebhookEvent)) event: PaymentWebhookEvent,
    @Headers("x-stub-timestamp") timestamp: string | undefined,
    @Headers("x-stub-signature") signature: string | undefined,
    @Req() request: FastifyRequest,
  ) {
    return this.subscriptions.webhook(provider, event, timestamp, signature, request.ip);
  }
}
