import assert from "node:assert/strict";
import { test } from "node:test";
import { ApiError } from "@linooks/contracts";
import { NextRequest } from "next/server";
import { studioApiProxy } from "./studio-api-proxy";

const jobId = "00000000-0000-4000-8000-000000000126";
const user = {
  id: "00000000-0000-4000-8000-000000000001",
  role: "admin",
  name: "Synthetic Admin",
  email: null,
  locale: "en",
};
function request(method: "GET" | "POST", origin = "https://admin.example.test") {
  return new NextRequest("https://admin.example.test/api/studio/books/42/tts", {
    method,
    headers: {
      host: "admin.example.test",
      origin,
      cookie: "ln_admin_store_access=synthetic-studio-access",
      ...(method === "POST" ? { "Content-Type": "application/json" } : {}),
    },
    ...(method === "POST" ? { body: JSON.stringify({ language: "en" }) } : {}),
  });
}
test("Studio proxy enqueues only an authenticated explicit API target and preserves 202", async () => {
  const previousFetch = globalThis.fetch;
  const previousMode = process.env.NEXT_PUBLIC_USE_MOCKS;
  process.env.NEXT_PUBLIC_USE_MOCKS = "false";
  const calls: { path: string; init?: RequestInit }[] = [];
  globalThis.fetch = async (input, init) => {
    const path = new URL(String(input)).pathname;
    calls.push({ path, init });
    if (path.endsWith("/auth/me"))
      return Response.json({ user, expiresAt: "2026-12-11T12:00:00Z" });
    assert.ok(path.endsWith("/admin/books/42/pages/tts"));
    return Response.json(
      { jobId, status: "queued", downloadUrl: null, createdAt: "2026-12-11T00:00:00Z" },
      { status: 202 },
    );
  };
  try {
    const response = await studioApiProxy(
      request("POST"),
      { params: Promise.resolve({ id: "42" }) },
      "enqueue",
    );
    assert.equal(response.status, 202);
    assert.equal((await response.json()).status, "queued");
    const enqueue = calls[1];
    assert.equal(enqueue.init?.method, "POST");
    assert.equal(
      (enqueue.init?.headers as Record<string, string>).Authorization,
      "Bearer synthetic-studio-access",
    );
    assert.deepEqual(JSON.parse(String(enqueue.init?.body)), { language: "en" });
    assert.equal(response.headers.get("Cache-Control"), "no-store");
  } finally {
    globalThis.fetch = previousFetch;
    if (previousMode === undefined) Reflect.deleteProperty(process.env, "NEXT_PUBLIC_USE_MOCKS");
    else process.env.NEXT_PUBLIC_USE_MOCKS = previousMode;
  }
});
test("Studio rejects cross-origin writes before authentication and does not hide API job errors", async () => {
  const previousFetch = globalThis.fetch;
  const previousMode = process.env.NEXT_PUBLIC_USE_MOCKS;
  process.env.NEXT_PUBLIC_USE_MOCKS = "false";
  let calls = 0;
  globalThis.fetch = async (input, init) => {
    calls++;
    const path = new URL(String(input)).pathname;
    if (path.endsWith("/auth/me"))
      return Response.json({ user, expiresAt: "2026-12-11T12:00:00Z" });
    assert.equal(init?.body, undefined);
    assert.equal(new Headers(init?.headers).get("Content-Type"), null);
    return Response.json(
      { error: { code: "NOT_FOUND", message: "job not found" } },
      { status: 404 },
    );
  };
  try {
    const forbidden = await studioApiProxy(
      request("POST", "https://outside.example.test"),
      { params: Promise.resolve({ id: "42" }) },
      "enqueue",
    );
    assert.equal(forbidden.status, 403);
    assert.equal(calls, 0);
    const missing = await studioApiProxy(
      request("GET"),
      { params: Promise.resolve({ id: "42", jobId }) },
      "status",
    );
    assert.equal(missing.status, 404);
    assert.equal(ApiError.parse(await missing.json()).error.code, "NOT_FOUND");
  } finally {
    globalThis.fetch = previousFetch;
    if (previousMode === undefined) Reflect.deleteProperty(process.env, "NEXT_PUBLIC_USE_MOCKS");
    else process.env.NEXT_PUBLIC_USE_MOCKS = previousMode;
  }
});
