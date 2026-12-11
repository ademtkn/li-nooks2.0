import { randomUUID } from "node:crypto";
import {
  CheckoutSession,
  type CreateSubscriptionRequest,
  type Pagination,
  type PaymentWebhookEvent,
  Plan,
  type RedeemCodeRequest,
  Subscription,
  UpgradeOptions,
  listResponse,
} from "@linooks/contracts";
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { and, asc, count, desc, eq, sql } from "drizzle-orm";
import { DatabaseService } from "../../database/database.service";
import {
  checkoutIntents,
  couponRedemptions,
  coupons,
  deputyProfiles,
  paymentWebhookEvents,
  payments,
  plans,
  subscriptions,
  users,
} from "../../database/schema";
import { AuditService } from "../audit/audit.service";
import type { AuthPrincipal } from "../auth/auth.service";
import { stubRequestHash, verifyStubSignature } from "./stub-signature";
import {
  type SubscriberScope,
  checkoutReturnUrl,
  couponCode,
  planAllowed,
  stubEventIdentity,
  subscriberScope,
} from "./subscriptions.rules";

type Executor = Pick<DatabaseService["db"], "select" | "insert" | "update" | "execute">;
type PlanRow = typeof plans.$inferSelect;
type SubscriptionRow = typeof subscriptions.$inferSelect;

@Injectable()
export class SubscriptionsService {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(AuditService) private readonly audit: AuditService,
    @Inject(ConfigService) private readonly config: ConfigService,
  ) {}
  private presentPlan(row: PlanRow): Plan {
    const parsed = Plan.safeParse({
      id: row.id,
      name: row.name,
      tier: row.tier,
      price: Number(row.price),
      currency: row.currency,
      durationDays: row.durationDays,
      features: row.features,
    });
    if (!parsed.success) throw new InternalServerErrorException("Stored plan violates contract");
    return parsed.data;
  }
  private present(row: SubscriptionRow, plan: PlanRow): Subscription {
    const status =
      row.expiresAt &&
      row.expiresAt.getTime() <= Date.now() &&
      ["trialing", "active", "past_due"].includes(row.status)
        ? "expired"
        : row.status;
    return Subscription.parse({
      id: row.id,
      plan: this.presentPlan(plan),
      tier: plan.tier,
      status,
      startedAt: row.startedAt.toISOString(),
      expiresAt: row.expiresAt?.toISOString() ?? null,
      autoRenew: row.autoRenew,
      source: row.source,
      ...(row.seatsUsed === null ? {} : { seatsUsed: row.seatsUsed }),
      ...(row.seatsMax === null ? {} : { seatsMax: row.seatsMax }),
    });
  }
  private async current(scope: SubscriberScope, db: Executor = this.database.db) {
    const [row] = await db
      .select({ subscription: subscriptions, plan: plans })
      .from(subscriptions)
      .innerJoin(plans, eq(subscriptions.planId, plans.id))
      .where(
        and(
          eq(subscriptions.subscriberType, scope.subscriberType),
          eq(subscriptions.subscriberId, scope.subscriberId),
        ),
      )
      .orderBy(desc(subscriptions.id))
      .limit(1);
    return row ?? null;
  }
  private live(row: Awaited<ReturnType<SubscriptionsService["current"]>>): boolean {
    return (
      !!row &&
      ["active", "trialing"].includes(row.subscription.status) &&
      (!row.subscription.expiresAt || row.subscription.expiresAt.getTime() > Date.now())
    );
  }
  private async lockScope(scope: SubscriberScope, db: Executor) {
    await db.execute(
      sql`select pg_advisory_xact_lock(hashtext(${`${scope.subscriberType}:${scope.subscriberId}`}))`,
    );
    const [user] = await db
      .select({ id: users.id, role: users.role, status: users.status })
      .from(users)
      .where(eq(users.id, scope.actorId))
      .for("update");
    if (!user || user.status !== "active" || user.role !== scope.role)
      throw new ForbiddenException();
    if (scope.subscriberType === "school") {
      const [profile] = await db
        .select({ schoolId: deputyProfiles.schoolId })
        .from(deputyProfiles)
        .where(eq(deputyProfiles.userId, scope.actorId))
        .for("update");
      if (!profile || String(profile.schoolId) !== scope.subscriberId)
        throw new ForbiddenException("School membership changed");
    }
  }
  private async getPlan(id: number, scope: SubscriberScope, db: Executor = this.database.db) {
    const [plan] = await db
      .select()
      .from(plans)
      .where(and(eq(plans.id, id), eq(plans.status, "active")))
      .limit(1);
    if (!plan) throw new NotFoundException("Plan unavailable");
    if (!planAllowed(scope, this.presentPlan(plan)))
      throw new ForbiddenException("Plan not available for this subscriber");
    return plan;
  }
  private stubSecret(): string {
    const enabled = this.config.get<unknown>("PAYMENT_STUB_ENABLED");
    const secret = this.config.get<string>("PAYMENT_STUB_SECRET") ?? "";
    if (
      !(enabled === true || enabled === "true") ||
      this.config.get<string>("NODE_ENV") === "production" ||
      secret.length < 64
    )
      throw new ServiceUnavailableException("Payment stub is disabled");
    return secret;
  }
  async list(page: Pagination) {
    const offset = (page.page - 1) * page.perPage;
    if (!Number.isSafeInteger(offset) || offset > 2147483647) throw new BadRequestException();
    return this.database.db.transaction(
      async (tx) => {
        const where = and(eq(plans.status, "active"), sql`${plans.price}>0`);
        const [total] = await tx.select({ value: count() }).from(plans).where(where);
        const rows = await tx
          .select()
          .from(plans)
          .where(where)
          .orderBy(asc(plans.id))
          .limit(page.perPage)
          .offset(offset);
        return listResponse(Plan).parse({
          data: rows.map((row) => this.presentPlan(row)),
          meta: { ...page, total: total.value, totalPages: Math.ceil(total.value / page.perPage) },
        });
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    );
  }
  async me(principal: AuthPrincipal) {
    const row = await this.current(subscriberScope(principal));
    if (!row) throw new NotFoundException("No paid subscription; account is Free");
    return this.present(row.subscription, row.plan);
  }
  async upgradeOptions(principal: AuthPrincipal) {
    const scope = subscriberScope(principal);
    const [current, available] = await Promise.all([
      this.current(scope),
      this.database.db
        .select()
        .from(plans)
        .where(eq(plans.status, "active"))
        .orderBy(asc(plans.id)),
    ]);
    const currentPlan = this.live(current) && current ? this.presentPlan(current.plan) : null;
    return UpgradeOptions.parse({
      currentPlan,
      availablePlans: available
        .map((row) => this.presentPlan(row))
        .filter((plan) => planAllowed(scope, plan) && plan.id !== currentPlan?.id),
      trialAvailable: false,
      trialDays: 0,
    });
  }
  async checkout(input: CreateSubscriptionRequest, principal: AuthPrincipal, ip?: string) {
    this.stubSecret();
    const scope = subscriberScope(principal);
    const origins = (this.config.get<string>("PAYMENT_RETURN_ORIGINS") ?? "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);
    const success = checkoutReturnUrl(input.successUrl, origins);
    checkoutReturnUrl(input.cancelUrl, origins);
    const id = randomUUID();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await this.database.db.transaction(async (tx) => {
      await this.lockScope(scope, tx);
      await this.getPlan(input.planId, scope, tx);
      const current = await this.current(scope, tx);
      if (this.live(current) && current?.subscription.status === "active")
        throw new ConflictException("A payment stub cannot replace an active paid subscription");
      await tx.insert(checkoutIntents).values({
        id,
        userId: scope.actorId,
        subscriberType: scope.subscriberType,
        subscriberId: scope.subscriberId,
        planId: input.planId,
        successUrl: success.href,
        cancelUrl: input.cancelUrl,
        expiresAt,
        status: "pending",
      });
      await this.audit.record(
        {
          actorId: scope.actorId,
          action: "subscriptions.checkout_stub_created",
          entity: "checkout_intent",
          entityId: id,
          ip,
        },
        tx,
      );
    });
    success.searchParams.set("checkout", "stub");
    success.searchParams.set("intent", id);
    success.searchParams.set("stubExpiresAt", expiresAt.toISOString());
    return CheckoutSession.parse({ provider: "finansline", redirectUrl: success.href });
  }
  async redeem(input: RedeemCodeRequest, principal: AuthPrincipal, ip?: string) {
    const scope = subscriberScope(principal);
    const code = couponCode(input.code);
    return this.database.db.transaction(async (tx) => {
      await this.lockScope(scope, tx);
      const [coupon] = await tx.select().from(coupons).where(eq(coupons.code, code)).for("update");
      if (!coupon || (coupon.validUntil && coupon.validUntil.getTime() <= Date.now()))
        throw new NotFoundException("Code unavailable");
      if (coupon.discountPercent !== 100)
        throw new BadRequestException("Only full grant codes can activate access");
      if (coupon.redemptions >= coupon.maxRedemptions)
        throw new ConflictException("Code exhausted");
      const [used] = await tx
        .select({ id: couponRedemptions.id })
        .from(couponRedemptions)
        .where(
          and(
            eq(couponRedemptions.couponId, coupon.id),
            eq(couponRedemptions.subscriberType, scope.subscriberType),
            eq(couponRedemptions.subscriberId, scope.subscriberId),
          ),
        )
        .limit(1);
      if (used) throw new ConflictException("Code already redeemed");
      const plan = await this.getPlan(coupon.planId, scope, tx);
      const previous = await this.current(scope, tx);
      if (this.live(previous) && previous?.subscription.status === "active")
        throw new ConflictException("An active paid subscription cannot be replaced by a grant");
      if (previous && this.live(previous))
        await tx
          .update(subscriptions)
          .set({ status: "canceled", updatedAt: new Date() })
          .where(eq(subscriptions.id, previous.subscription.id));
      const now = new Date();
      const [subscription] = await tx
        .insert(subscriptions)
        .values({
          subscriberType: scope.subscriberType,
          subscriberId: scope.subscriberId,
          planId: plan.id,
          status: "active",
          startedAt: now,
          expiresAt: new Date(now.getTime() + plan.durationDays * 86400000),
          autoRenew: false,
          source: "manual",
        })
        .returning();
      await tx.insert(couponRedemptions).values({
        couponId: coupon.id,
        userId: scope.actorId,
        subscriberType: scope.subscriberType,
        subscriberId: scope.subscriberId,
        subscriptionId: subscription.id,
      });
      await tx
        .update(coupons)
        .set({ redemptions: coupon.redemptions + 1 })
        .where(eq(coupons.id, coupon.id));
      await this.audit.record(
        {
          actorId: scope.actorId,
          action: "subscriptions.code_redeemed",
          entity: "subscription",
          entityId: String(subscription.id),
          ip,
        },
        tx,
      );
      return this.present(subscription, plan);
    });
  }
  async webhook(
    provider: string,
    input: PaymentWebhookEvent,
    timestamp: unknown,
    signature: unknown,
    ip?: string,
  ) {
    const secret = this.stubSecret();
    if (
      provider !== "finansline" ||
      input.provider !== provider ||
      input.type !== "checkout.stub.confirmed"
    )
      throw new BadRequestException("Unsupported local payment event");
    verifyStubSignature(input, timestamp, signature, secret);
    const identity = stubEventIdentity(input.raw);
    const hash = stubRequestHash(input);
    await this.database.db.transaction(async (tx) => {
      // Event identity is locked before intent scope; duplicates replay no grant or payment mutation.
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtext(${`payment-stub:${provider}:${identity.eventId}`}))`,
      );
      const [previous] = await tx
        .select()
        .from(paymentWebhookEvents)
        .where(
          and(
            eq(paymentWebhookEvents.provider, "finansline"),
            eq(paymentWebhookEvents.eventId, identity.eventId),
          ),
        )
        .limit(1);
      if (previous) {
        if (previous.requestHash !== hash) throw new ConflictException("Event identity reused");
        return;
      }
      const [intent] = await tx
        .select()
        .from(checkoutIntents)
        .where(eq(checkoutIntents.id, identity.intentId))
        .for("update");
      if (!intent) throw new NotFoundException("Checkout intent unavailable");
      if (intent.status !== "pending" || intent.expiresAt.getTime() <= Date.now())
        throw new ConflictException("Checkout intent expired or consumed");
      const scope: SubscriberScope = {
        actorId: intent.userId,
        subscriberType: intent.subscriberType,
        subscriberId: intent.subscriberId,
        role: intent.subscriberType === "parent" ? "parent" : "deputy",
      };
      await this.lockScope(scope, tx);
      const plan = await this.getPlan(intent.planId, scope, tx);
      const current = await this.current(scope, tx);
      if (this.live(current) && current?.subscription.status === "active")
        throw new ConflictException("A payment stub cannot replace an active paid subscription");
      if (current && this.live(current))
        await tx
          .update(subscriptions)
          .set({ status: "canceled", updatedAt: new Date() })
          .where(eq(subscriptions.id, current.subscription.id));
      const now = new Date();
      const [subscription] = await tx
        .insert(subscriptions)
        .values({
          subscriberType: scope.subscriberType,
          subscriberId: scope.subscriberId,
          planId: plan.id,
          status: "trialing",
          startedAt: now,
          expiresAt: new Date(now.getTime() + Math.min(7, plan.durationDays) * 86400000),
          autoRenew: false,
          source: "finansline",
        })
        .returning();
      await tx.insert(payments).values({
        subscriptionId: subscription.id,
        provider: "finansline",
        providerRef: `stub:${identity.eventId}`,
        amount: "0.00",
        currency: plan.currency,
        status: "stub_confirmed",
        raw: { stub: true, eventId: identity.eventId, intentId: intent.id },
      });
      await tx
        .update(checkoutIntents)
        .set({ status: "completed", subscriptionId: subscription.id })
        .where(eq(checkoutIntents.id, intent.id));
      await tx.insert(paymentWebhookEvents).values({
        provider: "finansline",
        eventId: identity.eventId,
        requestHash: hash,
        intentId: intent.id,
        subscriptionId: subscription.id,
      });
      await this.audit.record(
        {
          actorId: scope.actorId,
          action: "subscriptions.payment_stub_confirmed",
          entity: "subscription",
          entityId: String(subscription.id),
          ip,
        },
        tx,
      );
    });
  }
}
