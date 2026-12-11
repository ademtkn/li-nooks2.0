import { createHmac } from "node:crypto";
import { BadRequestException, ForbiddenException, UnauthorizedException } from "@nestjs/common";
import type { AuthPrincipal } from "../auth/auth.service";
import { canonicalStubJson, stubRequestHash, verifyStubSignature } from "./stub-signature";
import {
  checkoutReturnUrl,
  couponCode,
  planAllowed,
  stubEventIdentity,
  subscriberScope,
} from "./subscriptions.rules";
const user = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Synthetic parent",
  role: "parent" as const,
  email: null,
  locale: "en" as const,
};
const principal = {
  user,
  sessionId: "synthetic-session",
  expiresAt: "2026-12-11T12:00:00Z",
} satisfies AuthPrincipal;
describe("subscription scope and stub protocol", () => {
  it("uses trusted parent/school identity and rejects unmapped deputy or teacher", () => {
    expect(subscriberScope(principal).subscriberId).toBe(user.id);
    expect(
      subscriberScope({ ...principal, user: { ...user, role: "deputy", schoolId: 4 } }),
    ).toMatchObject({ subscriberType: "school", subscriberId: "4" });
    expect(() => subscriberScope({ ...principal, user: { ...user, role: "deputy" } })).toThrow(
      ForbiddenException,
    );
    expect(() => subscriberScope({ ...principal, user: { ...user, role: "teacher" } })).toThrow(
      ForbiddenException,
    );
    expect(planAllowed(subscriberScope(principal), { tier: "individual" })).toBe(true);
    expect(planAllowed(subscriberScope(principal), { tier: "school" })).toBe(false);
  });
  it("restricts checkout return URLs and rejects credentials/fragments/external origins", () => {
    const origins = ["http://localhost:3000", "https://www.li-nooks.com"];
    expect(checkoutReturnUrl("http://localhost:3000/pricing?lang=ky", origins).pathname).toBe(
      "/pricing",
    );
    for (const url of [
      "https://evil.example/pricing",
      "https://user:password@www.li-nooks.com/pricing",
      "https://www.li-nooks.com/pricing#token",
      "https://www.li-nooks.com/pricing?access_token=private",
    ])
      expect(() => checkoutReturnUrl(url, origins)).toThrow(BadRequestException);
  });
  it("normalizes grant codes without accepting empty or whitespace-only input", () => {
    expect(couponCode(" synth-grant ")).toBe("SYNTH-GRANT");
    expect(() => couponCode(" ")).toThrow(BadRequestException);
  });
  it("validates minimal stub event identity and rejects caller-supplied ownership fields", () => {
    expect(stubEventIdentity({ eventId: "synthetic:1", checkoutIntentId: user.id }).intentId).toBe(
      user.id,
    );
    expect(() =>
      stubEventIdentity({
        eventId: "event",
        checkoutIntentId: user.id,
        subscriberId: "another-parent",
      }),
    ).toThrow(BadRequestException);
  });
  it("signs canonical JSON independent of object key order, with timestamp freshness", () => {
    const event = {
      provider: "finansline",
      type: "checkout.stub.confirmed",
      raw: { eventId: "synthetic", checkoutIntentId: user.id },
    };
    const secret = "synthetic-signature-secret".repeat(4);
    const timestamp = "1796990400";
    const now = Number(timestamp) * 1000;
    const signature = `sha256=${createHmac("sha256", secret)
      .update(`${timestamp}.${canonicalStubJson(event)}`)
      .digest("hex")}`;
    expect(() => verifyStubSignature(event, timestamp, signature, secret, now)).not.toThrow();
    expect(stubRequestHash(event)).toBe(
      stubRequestHash({ raw: event.raw, type: event.type, provider: event.provider }),
    );
    expect(() => verifyStubSignature(event, timestamp, signature, secret, now + 301000)).toThrow(
      UnauthorizedException,
    );
    expect(() =>
      verifyStubSignature({ ...event, type: "changed" }, timestamp, signature, secret, now),
    ).toThrow(UnauthorizedException);
    expect(() => verifyStubSignature(event, timestamp, undefined, secret, now)).toThrow(
      UnauthorizedException,
    );
  });
});
