import assert from "node:assert/strict";
import test from "node:test";
import { AdultApiError } from "./adult-api-client";
import { checkoutPreview, createPricingApi } from "./pricing-api";
import { pricingCopies } from "./pricing-copy";
const plan = {
  id: 1,
  name: "Synthetic test access",
  tier: "individual",
  price: 25,
  currency: "KGS",
  durationDays: 30,
  features: ["Synthetic feature"],
};
const subscription = {
  id: 2,
  plan,
  tier: "individual",
  status: "active",
  startedAt: "2026-12-11T00:00:00Z",
  expiresAt: "2027-01-10T00:00:00Z",
  autoRenew: false,
  source: "manual",
};
test("Free is represented by absent subscription and currentPlan null, never a fake zero-price Plan DTO", async () => {
  const api = createPricingApi({
    request: async (path) => {
      if (path === "/subscriptions/me") throw new AdultApiError("NOT_FOUND");
      if (path.includes("upgrade-options"))
        return { currentPlan: null, availablePlans: [plan], trialAvailable: false };
      return { data: [plan], meta: { page: 1, perPage: 100, total: 1, totalPages: 1 } };
    },
  });
  assert.equal(await api.current("en"), null);
  assert.equal((await api.options("en")).currentPlan, null);
  assert.equal((await api.plans("en")).data[0].price, 25);
});
test("unauthorized and offline subscription failures remain explicit rather than becoming Free", async () => {
  for (const error of [
    new AdultApiError("UNAUTHENTICATED"),
    new AdultApiError("INTERNAL", "offline"),
  ]) {
    const api = createPricingApi({
      request: async () => {
        throw error;
      },
    });
    await assert.rejects(api.current("en"), (caught) => caught === error);
  }
});
test("checkout sends shared request shape and only accepts the application's stub redirect", async () => {
  const calls: { path: string; options: unknown }[] = [];
  const redirect =
    "http://localhost:3000/pricing?lang=ky&checkout=stub&intent=00000000-0000-4000-8000-000000000001&stubExpiresAt=2026-12-11T12%3A00%3A00Z";
  const api = createPricingApi({
    request: async (path, _locale, options) => {
      calls.push({ path, options });
      return { provider: "finansline", redirectUrl: redirect };
    },
  });
  const result = await api.checkout(1, "ky", "http://localhost:3000");
  assert.equal(result.intentId, "00000000-0000-4000-8000-000000000001");
  assert.deepEqual(calls[0], {
    path: "/subscriptions/checkout",
    options: {
      method: "POST",
      body: {
        planId: 1,
        provider: "finansline",
        successUrl: "http://localhost:3000/pricing?lang=ky",
        cancelUrl: "http://localhost:3000/pricing?lang=ky",
      },
    },
  });
  assert.throws(() =>
    checkoutPreview(
      { provider: "finansline", redirectUrl: redirect.replace("localhost:3000", "evil.example") },
      "http://localhost:3000",
    ),
  );
  assert.throws(() =>
    checkoutPreview(
      {
        provider: "finansline",
        redirectUrl: "http://localhost:3000/pricing?checkout=stub&intent=invalid",
      },
      "http://localhost:3000",
    ),
  );
});
test("full grant redemption is confirmed by parsed server subscription and empty codes do not request", async () => {
  const calls: unknown[] = [];
  const api = createPricingApi({
    request: async (_path, _locale, options) => {
      calls.push(options?.body);
      return subscription;
    },
  });
  assert.equal((await api.redeem(" SYNTHETIC-GRANT ", "en")).source, "manual");
  assert.deepEqual(calls, [{ code: "SYNTHETIC-GRANT" }]);
  await assert.rejects(api.redeem(" ", "en"));
  assert.equal(calls.length, 1);
});
test("plan API rejects zero-price or malformed response data instead of inventing paid status", async () => {
  const api = createPricingApi({
    request: async () => ({
      data: [{ ...plan, price: 0 }],
      meta: { page: 1, perPage: 100, total: 1, totalPages: 1 },
    }),
  });
  await assert.rejects(api.plans("en"));
});
test("pricing UI copy retains all languages and interpolation placeholders", () => {
  const keys = Object.keys(pricingCopies.en).sort();
  for (const copy of Object.values(pricingCopies)) {
    assert.deepEqual(Object.keys(copy).sort(), keys);
    for (const key of keys) {
      const typed = key as keyof typeof pricingCopies.en;
      assert.ok(copy[typed].trim());
      assert.deepEqual(
        [...copy[typed].matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort(),
        [...pricingCopies.en[typed].matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort(),
        key,
      );
    }
  }
});
