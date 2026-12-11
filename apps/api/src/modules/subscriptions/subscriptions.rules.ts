import { type Plan, Uuid } from "@linooks/contracts";
import { BadRequestException, ForbiddenException } from "@nestjs/common";
import type { AuthPrincipal } from "../auth/auth.service";

export type SubscriberScope = {
  actorId: string;
  subscriberType: "parent" | "school";
  subscriberId: string;
  role: "parent" | "deputy";
};
export function subscriberScope(principal: AuthPrincipal): SubscriberScope {
  const { user } = principal;
  if (user.role === "parent")
    return { actorId: user.id, subscriberType: "parent", subscriberId: user.id, role: "parent" };
  if (
    user.role === "deputy" &&
    typeof user.schoolId === "number" &&
    Number.isSafeInteger(user.schoolId) &&
    user.schoolId > 0
  )
    return {
      actorId: user.id,
      subscriberType: "school",
      subscriberId: String(user.schoolId),
      role: "deputy",
    };
  throw new ForbiddenException("A trusted subscriber context is required");
}
export function planAllowed(scope: SubscriberScope, plan: Pick<Plan, "tier">): boolean {
  return scope.role === "parent"
    ? plan.tier === "individual"
    : plan.tier === "class" || plan.tier === "school";
}
export function checkoutReturnUrl(value: string, origins: string[]): URL {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new BadRequestException("Invalid return URL");
  }
  if (
    !origins.includes(url.origin) ||
    url.username ||
    url.password ||
    url.hash ||
    (url.protocol !== "https:" &&
      !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname))) ||
    [...url.searchParams.keys()].some((key) => key !== "lang")
  )
    throw new BadRequestException("Return URL must use an approved application origin");
  return url;
}
export function couponCode(value: string): string {
  const code = value.trim().toUpperCase();
  if (!/^[A-Z0-9_-]{3,64}$/.test(code)) throw new BadRequestException("Invalid code");
  return code;
}
export function stubEventIdentity(raw: Record<string, unknown>) {
  if (
    Object.keys(raw).some((key) => !["eventId", "checkoutIntentId"].includes(key)) ||
    typeof raw.eventId !== "string" ||
    !/^[A-Za-z0-9:_-]{1,128}$/.test(raw.eventId)
  )
    throw new BadRequestException("Invalid stub event");
  const intent = Uuid.safeParse(raw.checkoutIntentId);
  if (!intent.success) throw new BadRequestException("Invalid stub checkout intent");
  return { eventId: raw.eventId, intentId: intent.data };
}
