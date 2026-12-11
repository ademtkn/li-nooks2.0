import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { BadRequestException, UnauthorizedException } from "@nestjs/common";

/** Canonical JSON for this local stub protocol; it is not a FinansLine protocol implementation. */
export function canonicalStubJson(value: unknown, depth = 0): string {
  if (depth > 24) throw new BadRequestException("Stub payload is too deeply nested");
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean" ||
    (typeof value === "number" && Number.isFinite(value))
  )
    return JSON.stringify(value);
  if (Array.isArray(value))
    return `[${value.map((item) => canonicalStubJson(item, depth + 1)).join(",")}]`;
  if (value && typeof value === "object")
    return `{${Object.keys(value)
      .sort()
      .map(
        (key) =>
          `${JSON.stringify(key)}:${canonicalStubJson((value as Record<string, unknown>)[key], depth + 1)}`,
      )
      .join(",")}}`;
  throw new BadRequestException("Stub payload must contain JSON values");
}
export function stubRequestHash(event: unknown): string {
  return createHash("sha256").update(canonicalStubJson(event)).digest("hex");
}
export function verifyStubSignature(
  event: unknown,
  timestamp: unknown,
  signature: unknown,
  secret: string,
  now = Date.now(),
): void {
  if (
    typeof timestamp !== "string" ||
    !/^\d{10}$/.test(timestamp) ||
    typeof signature !== "string" ||
    !/^sha256=[a-f0-9]{64}$/.test(signature) ||
    Math.abs(Math.floor(now / 1000) - Number(timestamp)) > 300
  )
    throw new UnauthorizedException("Invalid stub signature");
  const expected = createHmac("sha256", secret)
    .update(`${timestamp}.${canonicalStubJson(event)}`)
    .digest();
  const actual = Buffer.from(signature.slice(7), "hex");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
    throw new UnauthorizedException("Invalid stub signature");
}
