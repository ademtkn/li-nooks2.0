import {
  CheckoutSession,
  CreateSubscriptionRequest,
  IsoDate,
  type Locale,
  Plan,
  RedeemCodeRequest,
  Subscription,
  UpgradeOptions,
  Uuid,
  listResponse,
} from "@linooks/contracts";
import { AdultApiError } from "./adult-api-client";
export type PricingTransport = {
  request(
    path: string,
    locale: Locale,
    options?: { method?: "GET" | "POST" | "PATCH"; body?: unknown; anonymous?: boolean },
  ): Promise<unknown>;
};
export function checkoutPreview(session: CheckoutSession, origin: string) {
  const url = new URL(session.redirectUrl);
  if (
    url.origin !== origin ||
    url.pathname !== "/pricing" ||
    url.username ||
    url.password ||
    url.hash ||
    url.searchParams.get("checkout") !== "stub"
  )
    throw new AdultApiError("INTERNAL", "response");
  const intentId = Uuid.safeParse(url.searchParams.get("intent"));
  const expiresAt = IsoDate.safeParse(url.searchParams.get("stubExpiresAt"));
  if (!intentId.success || !expiresAt.success) throw new AdultApiError("INTERNAL", "response");
  return {
    intentId: intentId.data,
    expiresAt: expiresAt.data,
    href: `${url.pathname}${url.search}`,
  };
}
export function createPricingApi(transport: PricingTransport) {
  return {
    async plans(locale: Locale) {
      return listResponse(Plan).parse(
        await transport.request("/plans?perPage=100", locale, { anonymous: true }),
      );
    },
    async current(locale: Locale) {
      try {
        return Subscription.parse(await transport.request("/subscriptions/me", locale));
      } catch (error) {
        if (error instanceof AdultApiError && error.code === "NOT_FOUND") return null;
        throw error;
      }
    },
    async options(locale: Locale) {
      return UpgradeOptions.parse(
        await transport.request("/subscriptions/upgrade-options", locale),
      );
    },
    async checkout(planId: number, locale: Locale, origin: string) {
      const success = new URL("/pricing", origin);
      if (locale !== "en") success.searchParams.set("lang", locale);
      const input = CreateSubscriptionRequest.parse({
        planId,
        provider: "finansline",
        successUrl: success.href,
        cancelUrl: success.href,
      });
      const session = CheckoutSession.parse(
        await transport.request("/subscriptions/checkout", locale, { method: "POST", body: input }),
      );
      return checkoutPreview(session, origin);
    },
    async redeem(code: string, locale: Locale) {
      const input = RedeemCodeRequest.parse({ code: code.trim() });
      if (!input.code) throw new AdultApiError("VALIDATION_ERROR");
      return Subscription.parse(
        await transport.request("/subscriptions/redeem", locale, { method: "POST", body: input }),
      );
    },
  };
}
