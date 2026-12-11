import { Module } from "@nestjs/common";
import { AuditModule } from "../audit/audit.module";
import {
  PaymentStubWebhookController,
  PlansController,
  SubscriptionsController,
} from "./subscriptions.controller";
import { SubscriptionsService } from "./subscriptions.service";
@Module({
  imports: [AuditModule],
  controllers: [PlansController, SubscriptionsController, PaymentStubWebhookController],
  providers: [SubscriptionsService],
  exports: [SubscriptionsService],
})
export class SubscriptionsModule {}
