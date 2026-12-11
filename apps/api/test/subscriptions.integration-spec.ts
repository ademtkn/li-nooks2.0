import { createHash, createHmac, randomUUID } from "node:crypto";
import {
  ApiError,
  CheckoutSession,
  LoginResponse,
  Plan,
  Subscription,
  UpgradeOptions,
  listResponse,
} from "@linooks/contracts";
import { ConfigService } from "@nestjs/config";
import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { argon2id, hash } from "argon2";
import { and, count, eq, inArray } from "drizzle-orm";
import type { InjectOptions } from "fastify";
import { DatabaseService } from "../src/database/database.service";
import {
  auditLogs,
  checkoutIntents,
  couponRedemptions,
  coupons,
  deputyProfiles,
  paymentWebhookEvents,
  payments,
  plans,
  refreshTokens,
  schools,
  subscriptions,
  users,
} from "../src/database/schema";
import { RedisService } from "../src/infrastructure/redis.service";
import { canonicalStubJson } from "../src/modules/subscriptions/stub-signature";

const IP = "198.51.100.248";
const secret = "synthetic-payment-stub-secret-".repeat(4);
const envKeys = [
  "PAYMENT_STUB_ENABLED",
  "PAYMENT_STUB_SECRET",
  "PAYMENT_RETURN_ORIGINS",
  "RATE_LIMIT_AUTH_MAX",
  "RATE_LIMIT_MAX",
] as const;
describe("Subscriptions HTTP integration (real PostgreSQL; explicitly signed non-production payment stub)", () => {
  let app: NestFastifyApplication | undefined;
  let db: DatabaseService;
  let redis: RedisService;
  let config: ConfigService;
  const prefix = `SUB-${randomUUID().replaceAll("-", "").toUpperCase()}`;
  const actorIds: string[] = [];
  const schoolIds: number[] = [];
  const sessions = new Map<string, LoginResponse>();
  const planIds: number[] = [];
  const couponIds: number[] = [];
  const oldEnv = new Map(envKeys.map((key) => [key, process.env[key]]));
  let parentPlan = 0;
  let schoolPlan = 0;
  let intentId = "";
  const password = `synthetic-${randomUUID()}`;
  function request(options: InjectOptions) {
    if (!app) throw new Error("Not initialized");
    return app.inject({ remoteAddress: IP, ...options });
  }
  function headers(account = "parentA") {
    const session = sessions.get(account);
    if (!session) throw new Error("Missing synthetic session");
    return { authorization: `Bearer ${session.accessToken}` };
  }
  function event(id: string, intent = intentId) {
    return {
      provider: "finansline" as const,
      type: "checkout.stub.confirmed",
      raw: { eventId: id, checkoutIntentId: intent },
    };
  }
  function signed(body: unknown, ageSec = 0) {
    const timestamp = String(Math.floor(Date.now() / 1000) - ageSec);
    return {
      "x-stub-timestamp": timestamp,
      "x-stub-signature": `sha256=${createHmac("sha256", secret)
        .update(`${timestamp}.${canonicalStubJson(body)}`)
        .digest("hex")}`,
    };
  }
  async function checkout(account = "parentA") {
    return request({
      method: "POST",
      url: "/api/v1/subscriptions/checkout",
      headers: headers(account),
      payload: {
        planId: parentPlan,
        provider: "finansline",
        successUrl: "http://localhost:3000/pricing?lang=en",
        cancelUrl: "http://localhost:3000/pricing",
      },
    });
  }
  function expectError(
    response: { statusCode: number; json: () => unknown },
    status: number,
    code: string,
  ) {
    expect(response.statusCode).toBe(status);
    expect(ApiError.parse(response.json()).error.code).toBe(code);
  }
  beforeAll(async () => {
    process.env.PAYMENT_STUB_ENABLED = "true";
    process.env.PAYMENT_STUB_SECRET = secret;
    process.env.PAYMENT_RETURN_ORIGINS = "http://localhost:3000";
    process.env.RATE_LIMIT_AUTH_MAX = "1000";
    process.env.RATE_LIMIT_MAX = "10000";
    const { createApplication } = await import("../src/application");
    app = await createApplication({ logger: process.env.SUBSCRIPTIONS_TEST_LOGGING === "true" });
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
    db = app.get(DatabaseService);
    redis = app.get(RedisService);
    config = app.get(ConfigService);
    for (const name of ["SchoolA", "SchoolB"]) {
      const [school] = await db.db
        .insert(schools)
        .values({
          name: `${prefix}-${name}`,
          country: "KG",
          locales: ["en"],
        })
        .returning();
      schoolIds.push(school.id);
    }
    const passwordHash = await hash(password, { type: argon2id });
    for (const name of ["parentA", "parentB", "parentC", "teacher", "deputy", "unscopedDeputy"]) {
      const id = randomUUID();
      actorIds.push(id);
      await db.db.insert(users).values({
        id,
        username: `${prefix}-${name}`,
        role:
          name === "teacher"
            ? "teacher"
            : name.toLowerCase().includes("deputy")
              ? "deputy"
              : "parent",
        passwordHash,
        locale: "en",
      });
      if (name === "deputy")
        await db.db.insert(deputyProfiles).values({
          userId: id,
          schoolId: schoolIds[0],
          name: `${prefix}-Deputy`,
        });
      const response = await request({
        method: "POST",
        url: "/api/v1/auth/login",
        payload: { username: `${prefix}-${name}`, password },
      });
      expect(response.statusCode).toBe(200);
      sessions.set(name, LoginResponse.parse(response.json()));
    }
    for (const tier of ["individual", "class", "school"] as const) {
      const [plan] = await db.db
        .insert(plans)
        .values({
          name: `${prefix}-${tier}`,
          tier,
          price: "25.00",
          currency: "KGS",
          durationDays: 30,
          features: ["Synthetic integration access"],
          status: "active",
        })
        .returning();
      planIds.push(plan.id);
      if (tier === "individual") parentPlan = plan.id;
      if (tier === "school") schoolPlan = plan.id;
    }
    for (const [name, discount, max] of [
      ["FULL", 100, 2],
      ["ONCE", 100, 1],
      ["PARTIAL", 50, 2],
    ] as const) {
      const [coupon] = await db.db
        .insert(coupons)
        .values({
          code: `${prefix}-${name}`,
          planId: parentPlan,
          discountPercent: discount,
          maxRedemptions: max,
          redemptions: 0,
          validUntil: new Date(Date.now() + 86400000),
        })
        .returning();
      couponIds.push(coupon.id);
    }
  });
  afterAll(async () => {
    try {
      if (db) {
        const intents = await db.db
          .select({ id: checkoutIntents.id })
          .from(checkoutIntents)
          .where(inArray(checkoutIntents.userId, actorIds));
        const subRows = await db.db
          .select({ id: subscriptions.id })
          .from(subscriptions)
          .where(inArray(subscriptions.subscriberId, [...actorIds, ...schoolIds.map(String)]));
        const subIds = subRows.map((row) => row.id);
        if (intents.length)
          await db.db.delete(paymentWebhookEvents).where(
            inArray(
              paymentWebhookEvents.intentId,
              intents.map((row) => row.id),
            ),
          );
        if (subIds.length)
          await db.db.delete(payments).where(inArray(payments.subscriptionId, subIds));
        if (couponIds.length)
          await db.db
            .delete(couponRedemptions)
            .where(inArray(couponRedemptions.couponId, couponIds));
        if (actorIds.length)
          await db.db.delete(checkoutIntents).where(inArray(checkoutIntents.userId, actorIds));
        if (subIds.length)
          await db.db.delete(subscriptions).where(inArray(subscriptions.id, subIds));
        if (couponIds.length) await db.db.delete(coupons).where(inArray(coupons.id, couponIds));
        if (planIds.length) await db.db.delete(plans).where(inArray(plans.id, planIds));
        if (actorIds.length) {
          await db.db.delete(auditLogs).where(inArray(auditLogs.actorId, actorIds));
          await db.db.delete(refreshTokens).where(inArray(refreshTokens.userId, actorIds));
          await db.db.delete(deputyProfiles).where(inArray(deputyProfiles.userId, actorIds));
          await db.db.delete(users).where(inArray(users.id, actorIds));
        }
        if (schoolIds.length) await db.db.delete(schools).where(inArray(schools.id, schoolIds));
      }
      if (redis?.client.status === "ready") {
        const ipHash = createHash("sha256").update(IP).digest("hex");
        await redis.client.del(`linooks:rate:auth:${ipHash}`, `linooks:rate:general:${ipHash}`);
      }
    } finally {
      await app?.close();
      for (const key of envKeys) {
        const value = oldEnv.get(key);
        if (value === undefined) Reflect.deleteProperty(process.env, key);
        else process.env[key] = value;
      }
    }
  });
  it("serves positive paid plan DTOs publicly and represents a new parent as Free without a fake zero-price plan", async () => {
    const response = await request({ method: "GET", url: "/api/v1/plans?perPage=100" });
    expect(response.statusCode).toBe(200);
    const page = listResponse(Plan).parse(response.json());
    expect(page.data.filter((plan) => planIds.includes(plan.id))).toHaveLength(3);
    expect(page.data.every((plan) => plan.price > 0 && plan.tier !== "free")).toBe(true);
    expectError(
      await request({ method: "GET", url: "/api/v1/subscriptions/me" }),
      401,
      "UNAUTHENTICATED",
    );
    expectError(
      await request({
        method: "GET",
        url: "/api/v1/subscriptions/me",
        headers: headers("teacher"),
      }),
      403,
      "FORBIDDEN",
    );
    expectError(
      await request({ method: "GET", url: "/api/v1/subscriptions/me", headers: headers() }),
      404,
      "NOT_FOUND",
    );
    const options = UpgradeOptions.parse(
      (
        await request({
          method: "GET",
          url: "/api/v1/subscriptions/upgrade-options",
          headers: headers(),
        })
      ).json(),
    );
    expect(options.currentPlan).toBeNull();
    expect(options.availablePlans.every((plan) => plan.tier === "individual")).toBe(true);
  });
  it("rejects unsafe returns and plans outside the subscriber's role", async () => {
    const body = {
      planId: parentPlan,
      provider: "finansline",
      successUrl: "https://evil.example/redirect",
      cancelUrl: "http://localhost:3000/pricing",
    };
    expectError(
      await request({
        method: "POST",
        url: "/api/v1/subscriptions/checkout",
        headers: headers(),
        payload: body,
      }),
      400,
      "VALIDATION_ERROR",
    );
    expectError(
      await request({
        method: "POST",
        url: "/api/v1/subscriptions/checkout",
        headers: headers(),
        payload: { ...body, successUrl: "http://localhost:3000/pricing", planId: schoolPlan },
      }),
      403,
      "FORBIDDEN",
    );
  });
  it("persists a scoped expiring checkout intent and never activates from its redirect URL alone", async () => {
    const response = await checkout();
    expect(response.statusCode).toBe(201);
    const redirect = new URL(CheckoutSession.parse(response.json()).redirectUrl);
    intentId = redirect.searchParams.get("intent") ?? "";
    expect(redirect.origin).toBe("http://localhost:3000");
    expect(redirect.searchParams.get("checkout")).toBe("stub");
    expect(intentId).toMatch(/^[a-f0-9-]{36}$/);
    const [intent] = await db.db
      .select()
      .from(checkoutIntents)
      .where(eq(checkoutIntents.id, intentId));
    expect(intent.userId).toBe(sessions.get("parentA")?.user.id);
    expect(intent.expiresAt.getTime() - Date.now()).toBeLessThanOrEqual(900000);
    expect(intent.status).toBe("pending");
    expectError(
      await request({ method: "GET", url: "/api/v1/subscriptions/me", headers: headers() }),
      404,
      "NOT_FOUND",
    );
  });
  it("requires fresh signatures before confirming a local trial and records no paid payment", async () => {
    const body = event(`${prefix}-CONFIRM`);
    expectError(
      await request({ method: "POST", url: "/api/v1/webhooks/payment/finansline", payload: body }),
      401,
      "UNAUTHENTICATED",
    );
    expectError(
      await request({
        method: "POST",
        url: "/api/v1/webhooks/payment/finansline",
        payload: body,
        headers: signed(body, 301),
      }),
      401,
      "UNAUTHENTICATED",
    );
    const confirmed = await Promise.all(
      Array.from({ length: 4 }, () =>
        request({
          method: "POST",
          url: "/api/v1/webhooks/payment/finansline",
          payload: body,
          headers: signed(body),
        }),
      ),
    );
    expect(confirmed.map((response) => response.statusCode)).toEqual([204, 204, 204, 204]);
    const current = Subscription.parse(
      (
        await request({ method: "GET", url: "/api/v1/subscriptions/me", headers: headers() })
      ).json(),
    );
    expect(current.status).toBe("trialing");
    expect(current.source).toBe("finansline");
    expect(current.autoRenew).toBe(false);
    const [payment] = await db.db
      .select()
      .from(payments)
      .where(eq(payments.subscriptionId, current.id));
    expect(Number(payment.amount)).toBe(0);
    expect(payment.status).toBe("stub_confirmed");
    expect(payment.raw.stub).toBe(true);
    expectError(
      await request({
        method: "GET",
        url: "/api/v1/subscriptions/me",
        headers: headers("parentB"),
      }),
      404,
      "NOT_FOUND",
    );
  });
  it("deduplicates signed webhook replay and rejects changed event identity or expired intents", async () => {
    const body = event(`${prefix}-CONFIRM`);
    const replay = await Promise.all(
      Array.from({ length: 4 }, () =>
        request({
          method: "POST",
          url: "/api/v1/webhooks/payment/finansline",
          payload: body,
          headers: signed(body),
        }),
      ),
    );
    expect(replay.every((response) => response.statusCode === 204)).toBe(true);
    const [total] = await db.db
      .select({ value: count() })
      .from(subscriptions)
      .where(eq(subscriptions.subscriberId, sessions.get("parentA")?.user.id ?? ""));
    expect(total.value).toBe(1);
    const changed = event(`${prefix}-CONFIRM`, randomUUID());
    expectError(
      await request({
        method: "POST",
        url: "/api/v1/webhooks/payment/finansline",
        payload: changed,
        headers: signed(changed),
      }),
      409,
      "CONFLICT",
    );
    const pending = CheckoutSession.parse((await checkout("parentB")).json());
    const expiredId = new URL(pending.redirectUrl).searchParams.get("intent") ?? "";
    await db.db
      .update(checkoutIntents)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(checkoutIntents.id, expiredId));
    const expired = event(`${prefix}-EXPIRED`, expiredId);
    expectError(
      await request({
        method: "POST",
        url: "/api/v1/webhooks/payment/finansline",
        payload: expired,
        headers: signed(expired),
      }),
      409,
      "CONFLICT",
    );
  });
  it("redeems a full grant once, replacing only the local trial and not processing partial discounts as free access", async () => {
    expectError(
      await request({
        method: "POST",
        url: "/api/v1/subscriptions/redeem",
        headers: headers(),
        payload: { code: `${prefix}-PARTIAL` },
      }),
      400,
      "VALIDATION_ERROR",
    );
    const granted = await request({
      method: "POST",
      url: "/api/v1/subscriptions/redeem",
      headers: headers(),
      payload: { code: ` ${prefix.toLowerCase()}-full ` },
    });
    expect(granted.statusCode).toBe(200);
    const subscription = Subscription.parse(granted.json());
    expect(subscription.status).toBe("active");
    expect(subscription.source).toBe("manual");
    expectError(
      await request({
        method: "POST",
        url: "/api/v1/subscriptions/redeem",
        headers: headers(),
        payload: { code: `${prefix}-FULL` },
      }),
      409,
      "CONFLICT",
    );
    expectError(await checkout(), 409, "CONFLICT");
  });
  it("serializes the last grant redemption across two different parent scopes", async () => {
    const responses = await Promise.all(
      ["parentB", "parentC"].map((account) =>
        request({
          method: "POST",
          url: "/api/v1/subscriptions/redeem",
          headers: headers(account),
          payload: { code: `${prefix}-ONCE` },
        }),
      ),
    );
    expect(responses.map((response) => response.statusCode).sort()).toEqual([200, 409]);
    const [coupon] = await db.db
      .select()
      .from(coupons)
      .where(eq(coupons.code, `${prefix}-ONCE`));
    expect(coupon.redemptions).toBe(1);
    const [rows] = await db.db
      .select({ value: count() })
      .from(couponRedemptions)
      .where(eq(couponRedemptions.couponId, coupon.id));
    expect(rows.value).toBe(1);
  });
  it("disables the stub in production even when its flag is set", async () => {
    const old = config.get("NODE_ENV");
    config.set("NODE_ENV", "production");
    try {
      const body = event(`${prefix}-PROD`);
      expect(
        (
          await request({
            method: "POST",
            url: "/api/v1/webhooks/payment/finansline",
            payload: body,
            headers: signed(body),
          })
        ).statusCode,
      ).toBe(503);
    } finally {
      config.set("NODE_ENV", old);
    }
  });
  it("uses trusted school membership, isolates school plans and rejects a pending intent after membership moves", async () => {
    expectError(
      await request({
        method: "GET",
        url: "/api/v1/subscriptions/me",
        headers: headers("unscopedDeputy"),
      }),
      403,
      "FORBIDDEN",
    );
    const response = await request({
      method: "GET",
      url: "/api/v1/subscriptions/upgrade-options",
      headers: headers("deputy"),
    });
    expect(response.statusCode).toBe(200);
    const options = UpgradeOptions.parse(response.json());
    expect(options.availablePlans.every((plan) => ["class", "school"].includes(plan.tier))).toBe(
      true,
    );
    const created = await request({
      method: "POST",
      url: "/api/v1/subscriptions/checkout",
      headers: headers("deputy"),
      payload: {
        planId: schoolPlan,
        provider: "finansline",
        successUrl: "http://localhost:3000/pricing",
        cancelUrl: "http://localhost:3000/pricing",
      },
    });
    expect(created.statusCode).toBe(201);
    const pendingId =
      new URL(CheckoutSession.parse(created.json()).redirectUrl).searchParams.get("intent") ?? "";
    const deputyId = sessions.get("deputy")?.user.id ?? "";
    await db.db
      .update(deputyProfiles)
      .set({ schoolId: schoolIds[1] })
      .where(eq(deputyProfiles.userId, deputyId));
    const body = event(`${prefix}-SCHOOL-MOVED`, pendingId);
    expectError(
      await request({
        method: "POST",
        url: "/api/v1/webhooks/payment/finansline",
        payload: body,
        headers: signed(body),
      }),
      403,
      "FORBIDDEN",
    );
    const [counted] = await db.db
      .select({ value: count() })
      .from(subscriptions)
      .where(inArray(subscriptions.subscriberId, schoolIds.map(String)));
    expect(counted.value).toBe(0);
  });
});
