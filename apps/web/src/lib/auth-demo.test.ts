import assert from "node:assert/strict";
import { test } from "node:test";
import { authErrorKey, validateEmailPreview } from "./auth-demo";

test("a valid signup preview returns no credentials or profile data", () => {
  const result = validateEmailPreview({
    fullName: "Demo Reader",
    email: "preview@example.invalid",
    password: "synthetic-preview-password",
    locale: "ky",
  });
  assert.deepEqual(result, { success: true });
});

test("signup preview follows shared email and password constraints", () => {
  const result = validateEmailPreview({
    fullName: "",
    email: "invalid-email",
    password: "short",
    locale: "ru",
  });
  assert.equal(result.success, false);
  if (!result.success) {
    assert.ok(result.fields.fullName?.length);
    assert.ok(result.fields.email?.length);
    assert.ok(result.fields.password?.length);
    assert.equal(JSON.stringify(result).includes("invalid-email"), false);
  }
});

test("shared API errors map to safe local messages", () => {
  assert.equal(
    authErrorKey({ error: { code: "RATE_LIMITED", message: "Server-specific details" } }),
    "auth.rateLimited",
  );
  assert.equal(
    authErrorKey({ error: { code: "UNAUTHENTICATED", message: "Server-specific details" } }),
    "auth.invalidCredentials",
  );
  assert.equal(
    authErrorKey({ error: { code: "INTERNAL", message: "Sensitive implementation detail" } }),
    "common.error",
  );
  assert.equal(authErrorKey(new Error("Unexpected failure")), "common.error");
  assert.equal(
    authErrorKey({ error: { code: "UNKNOWN", message: "Untrusted message" } }),
    "common.error",
  );
});
