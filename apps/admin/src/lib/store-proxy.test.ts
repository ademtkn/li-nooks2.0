import assert from "node:assert/strict";
import { test } from "node:test";
import { ApiError, LoginResponse } from "@linooks/contracts";
import { NextRequest, NextResponse } from "next/server";
import {
  apiFailure,
  applyStoreCookies,
  clearStoreCookies,
  sameOrigin,
  storeRequestJson,
} from "./store-proxy";

function request(
  origin: string | null = "https://admin.example.test",
  url = "https://admin.example.test/api/store-items",
) {
  return new NextRequest(url, {
    headers: { host: new URL(url).host, ...(origin ? { origin } : {}) },
  });
}
test("store writes require the same origin including protocol and port", () => {
  assert.equal(sameOrigin(request()), true);
  assert.equal(sameOrigin(request("https://outside.example.test")), false);
  assert.equal(sameOrigin(request("http://admin.example.test")), false);
  assert.equal(sameOrigin(request("malformed origin")), false);
  assert.equal(sameOrigin(request(null)), false);
  assert.equal(sameOrigin(request("https://admin.example.test:444")), false);
});
test("API tokens remain HttpOnly cookies scoped to the proxy and can be cleared together", () => {
  const user = {
    id: "00000000-0000-4000-8000-000000000001",
    role: "admin",
    name: "Synthetic Admin",
    email: null,
    locale: "en",
  };
  const session = LoginResponse.parse({
    user,
    accessToken: "synthetic-access",
    refreshToken: "synthetic-refresh",
  });
  const req = request();
  const response = applyStoreCookies(NextResponse.json(user), req, session);
  for (const cookie of response.cookies.getAll()) {
    assert.equal(cookie.httpOnly, true);
    assert.equal(cookie.secure, true);
    assert.equal(cookie.sameSite, "strict");
    assert.equal(cookie.path, "/api");
  }
  const cleared = clearStoreCookies(new NextResponse(null, { status: 204 }), req);
  assert.ok(cleared.cookies.getAll().every((cookie) => cookie.maxAge === 0 && cookie.value === ""));
});
test("invalid JSON and proxy failures use the shared API error shape", async () => {
  await assert.rejects(
    storeRequestJson(
      new NextRequest("http://localhost/api/store-items", { method: "POST", body: "{" }),
    ),
    (error: unknown) => error instanceof Error && error.message === "VALIDATION_ERROR",
  );
  const response = apiFailure("FORBIDDEN", 403);
  assert.equal(response.status, 403);
  assert.equal(ApiError.parse(await response.json()).error.code, "FORBIDDEN");
});

test("logout refreshes an expired access token then revokes the real bearer session", async () => {
  const { DELETE } = await import("../app/api/store-session/route");
  const calls: { path: string; init: RequestInit | undefined }[] = [];
  const previous = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const path = new URL(String(input)).pathname;
    calls.push({ path, init });
    if (path.endsWith("/auth/me"))
      return Response.json(
        { error: { code: "UNAUTHENTICATED", message: "expired" } },
        { status: 401 },
      );
    if (path.endsWith("/auth/refresh"))
      return Response.json({
        user: {
          id: "00000000-0000-4000-8000-000000000001",
          role: "admin",
          name: "Synthetic Admin",
          email: null,
          locale: "en",
        },
        accessToken: "synthetic-new-access",
        refreshToken: "synthetic-new-refresh",
      });
    if (path.endsWith("/auth/logout")) return new Response(null, { status: 204 });
    throw new Error("Unexpected request");
  };
  try {
    const req = new NextRequest("https://admin.example.test/api/store-session", {
      method: "DELETE",
      headers: {
        host: "admin.example.test",
        origin: "https://admin.example.test",
        cookie:
          "ln_admin_store_access=synthetic-expired; ln_admin_store_refresh=synthetic-old-refresh",
      },
    });
    const response = await DELETE(req);
    assert.equal(response.status, 204);
    const logout = calls.find((call) => call.path.endsWith("/auth/logout"));
    assert.ok(logout);
    assert.equal(
      (logout.init?.headers as Record<string, string>).Authorization,
      "Bearer synthetic-new-access",
    );
    assert.equal(logout.init?.body, undefined);
    assert.ok(response.cookies.getAll().every((cookie) => cookie.maxAge === 0));
  } finally {
    globalThis.fetch = previous;
  }
});
test("a non-admin API login is rejected and its newly issued session is revoked with bearer auth", async () => {
  const { POST } = await import("../app/api/store-session/route");
  const previousFetch = globalThis.fetch;
  const previousMode = process.env.NEXT_PUBLIC_USE_MOCKS;
  process.env.NEXT_PUBLIC_USE_MOCKS = "false";
  let logoutAuthorization = "";
  globalThis.fetch = async (input, init) => {
    const path = new URL(String(input)).pathname;
    if (path.endsWith("/auth/login"))
      return Response.json({
        user: {
          id: "00000000-0000-4000-8000-000000000002",
          role: "teacher",
          name: "Synthetic Teacher",
          email: null,
          locale: "en",
        },
        accessToken: "synthetic-teacher-access",
        refreshToken: "synthetic-teacher-refresh",
      });
    if (path.endsWith("/auth/logout")) {
      logoutAuthorization = (init?.headers as Record<string, string>).Authorization;
      return new Response(null, { status: 204 });
    }
    throw new Error("Unexpected request");
  };
  try {
    const req = new NextRequest("https://admin.example.test/api/store-session", {
      method: "POST",
      headers: {
        host: "admin.example.test",
        origin: "https://admin.example.test",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ username: "synthetic-teacher", password: "synthetic-password" }),
    });
    const response = await POST(req);
    assert.equal(response.status, 403);
    assert.equal(logoutAuthorization, "Bearer synthetic-teacher-access");
    assert.equal(ApiError.parse(await response.json()).error.code, "FORBIDDEN");
  } finally {
    globalThis.fetch = previousFetch;
    if (previousMode === undefined) Reflect.deleteProperty(process.env, "NEXT_PUBLIC_USE_MOCKS");
    else process.env.NEXT_PUBLIC_USE_MOCKS = previousMode;
  }
});

test("a refreshed session is retained when a catalog write returns a conflict", async () => {
  const { POST } = await import("../app/api/store-items/route");
  const previousFetch = globalThis.fetch;
  const previousMode = process.env.NEXT_PUBLIC_USE_MOCKS;
  process.env.NEXT_PUBLIC_USE_MOCKS = "false";
  globalThis.fetch = async (input) => {
    const path = new URL(String(input)).pathname;
    if (path.endsWith("/auth/me"))
      return Response.json(
        { error: { code: "UNAUTHENTICATED", message: "expired" } },
        { status: 401 },
      );
    if (path.endsWith("/auth/refresh"))
      return Response.json({
        user: {
          id: "00000000-0000-4000-8000-000000000001",
          role: "admin",
          name: "Synthetic Admin",
          email: null,
          locale: "en",
        },
        accessToken: "synthetic-new-access",
        refreshToken: "synthetic-new-refresh",
      });
    if (path.endsWith("/admin/store-items"))
      return Response.json({ error: { code: "CONFLICT", message: "changed" } }, { status: 409 });
    throw new Error("Unexpected request");
  };
  try {
    const req = new NextRequest("https://admin.example.test/api/store-items", {
      method: "POST",
      headers: {
        host: "admin.example.test",
        origin: "https://admin.example.test",
        "Content-Type": "application/json",
        cookie:
          "ln_admin_store_access=synthetic-expired; ln_admin_store_refresh=synthetic-old-refresh",
      },
      body: JSON.stringify({
        name: "Synthetic Owl",
        kind: "avatar",
        price: 25,
        status: "active",
        imageKey: "avatars/paid/Bee.png",
      }),
    });
    const response = await POST(req);
    assert.equal(response.status, 409);
    assert.equal(response.cookies.get("ln_admin_store_refresh")?.value, "synthetic-new-refresh");
    assert.equal(ApiError.parse(await response.json()).error.code, "CONFLICT");
  } finally {
    globalThis.fetch = previousFetch;
    if (previousMode === undefined) Reflect.deleteProperty(process.env, "NEXT_PUBLIC_USE_MOCKS");
    else process.env.NEXT_PUBLIC_USE_MOCKS = previousMode;
  }
});

test("a post-rotation session read failure retains cookies and the next read can recover", async () => {
  const { GET } = await import("../app/api/store-session/route");
  const previousFetch = globalThis.fetch;
  const previousMode = process.env.NEXT_PUBLIC_USE_MOCKS;
  process.env.NEXT_PUBLIC_USE_MOCKS = "false";
  try {
    for (const failure of ["http", "network", "malformed"] as const) {
      const access = `synthetic-rotated-access-${failure}`;
      const refresh = `synthetic-rotated-refresh-${failure}`;
      let recovered = false;
      let rotations = 0;
      const user = {
        id: "00000000-0000-4000-8000-000000000001",
        role: "admin",
        name: "Synthetic Admin",
        email: null,
        locale: "en",
      };
      globalThis.fetch = async (input, init) => {
        const path = new URL(String(input)).pathname;
        if (path.endsWith("/auth/refresh")) {
          rotations++;
          return Response.json({ user, accessToken: access, refreshToken: refresh });
        }
        if (!path.endsWith("/auth/me")) throw new Error("Unexpected request");
        if (new Headers(init?.headers).get("Authorization") !== `Bearer ${access}`)
          return Response.json(
            { error: { code: "UNAUTHENTICATED", message: "expired" } },
            { status: 401 },
          );
        if (recovered) return Response.json({ user, expiresAt: "2026-12-11T12:00:00Z" });
        if (failure === "network") throw new Error("Synthetic session read outage");
        if (failure === "malformed") return Response.json({ user });
        return Response.json(
          { error: { code: "INTERNAL", message: "Synthetic read unavailable" } },
          { status: 503 },
        );
      };
      const failed = await GET(
        new NextRequest("https://admin.example.test/api/store-session", {
          headers: {
            cookie: `ln_admin_store_access=synthetic-expired-${failure}; ln_admin_store_refresh=synthetic-old-refresh-${failure}`,
          },
        }),
      );
      assert.equal(failed.status, failure === "http" ? 503 : 502);
      assert.equal(failed.cookies.get("ln_admin_store_access")?.value, access);
      assert.equal(failed.cookies.get("ln_admin_store_refresh")?.value, refresh);
      assert.ok(failed.cookies.getAll().every((cookie) => cookie.httpOnly && cookie.maxAge !== 0));
      recovered = true;
      const retry = await GET(
        new NextRequest("https://admin.example.test/api/store-session", {
          headers: { cookie: `ln_admin_store_access=${access}; ln_admin_store_refresh=${refresh}` },
        }),
      );
      assert.equal(retry.status, 200);
      assert.equal((await retry.json()).user.role, "admin");
      assert.equal(rotations, 1);
    }
  } finally {
    globalThis.fetch = previousFetch;
    if (previousMode === undefined) Reflect.deleteProperty(process.env, "NEXT_PUBLIC_USE_MOCKS");
    else process.env.NEXT_PUBLIC_USE_MOCKS = previousMode;
  }
});

test("archive proxy sends no JSON content type when DELETE has no body", async () => {
  const { DELETE } = await import("../app/api/store-items/[id]/route");
  const previousFetch = globalThis.fetch;
  const previousMode = process.env.NEXT_PUBLIC_USE_MOCKS;
  process.env.NEXT_PUBLIC_USE_MOCKS = "false";
  let deleted = false;
  globalThis.fetch = async (input, init) => {
    const path = new URL(String(input)).pathname;
    if (path.endsWith("/auth/me"))
      return Response.json({
        user: {
          id: "00000000-0000-4000-8000-000000000001",
          role: "admin",
          name: "Synthetic Admin",
          email: null,
          locale: "en",
        },
        expiresAt: "2027-01-01T00:00:00Z",
      });
    if (path.endsWith("/admin/store-items/1")) {
      deleted = true;
      assert.equal(init?.method, "DELETE");
      assert.equal(init?.body, undefined);
      assert.equal((init?.headers as Record<string, string>)["Content-Type"], undefined);
      assert.equal(
        (init?.headers as Record<string, string>).Authorization,
        "Bearer synthetic-access",
      );
      return new Response(null, { status: 204 });
    }
    throw new Error("Unexpected request");
  };
  try {
    const req = new NextRequest("https://admin.example.test/api/store-items/1", {
      method: "DELETE",
      headers: {
        host: "admin.example.test",
        origin: "https://admin.example.test",
        cookie: "ln_admin_store_access=synthetic-access",
      },
    });
    const response = await DELETE(req, { params: Promise.resolve({ id: "1" }) });
    assert.equal(response.status, 204);
    assert.equal(deleted, true);
  } finally {
    globalThis.fetch = previousFetch;
    if (previousMode === undefined) Reflect.deleteProperty(process.env, "NEXT_PUBLIC_USE_MOCKS");
    else process.env.NEXT_PUBLIC_USE_MOCKS = previousMode;
  }
});

test("concurrent expired sessions coalesce one rotation and reuse its result only for a short grace window", async () => {
  const { authenticateStore } = await import("./store-proxy");
  const previousFetch = globalThis.fetch;
  const previousNow = Date.now;
  let now = previousNow();
  Date.now = () => now;
  let refreshes = 0;
  let release = () => {};
  let started = () => {};
  const refreshing = new Promise<void>((resolve) => {
    started = resolve;
  });
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  globalThis.fetch = async (input) => {
    const path = new URL(String(input)).pathname;
    if (path.endsWith("/auth/me"))
      return Response.json(
        { error: { code: "UNAUTHENTICATED", message: "expired" } },
        { status: 401 },
      );
    if (path.endsWith("/auth/refresh")) {
      refreshes++;
      started();
      await gate;
      if (refreshes > 1)
        return Response.json(
          { error: { code: "UNAUTHENTICATED", message: "already rotated" } },
          { status: 401 },
        );
      return Response.json({
        user: {
          id: "00000000-0000-4000-8000-000000000001",
          role: "admin",
          name: "Synthetic Concurrent Admin",
          email: null,
          locale: "en",
        },
        accessToken: "synthetic-coalesced-access",
        refreshToken: "synthetic-coalesced-refresh",
      });
    }
    throw new Error("Unexpected request");
  };
  const req = () =>
    new NextRequest("https://admin.example.test/api/store-session", {
      headers: {
        cookie:
          "ln_admin_store_access=synthetic-concurrent-expired; ln_admin_store_refresh=synthetic-concurrent-old-refresh",
      },
    });
  try {
    const first = authenticateStore(req());
    const second = authenticateStore(req());
    await refreshing;
    release();
    const sessions = await Promise.all([first, second]);
    assert.equal(refreshes, 1);
    assert.equal(sessions[0].access, "synthetic-coalesced-access");
    assert.equal(sessions[1].renewed, sessions[0].renewed);
    assert.equal((await authenticateStore(req())).renewed, sessions[0].renewed);
    assert.equal(refreshes, 1);
    now += 2_001;
    await assert.rejects(
      authenticateStore(req()),
      (error: unknown) => error instanceof Error && error.message === "UNAUTHENTICATED",
    );
    assert.equal(refreshes, 2);
  } finally {
    release();
    globalThis.fetch = previousFetch;
    Date.now = previousNow;
  }
});

test("late unauthorized and network-failed session GETs never clear a winning request's cookies", async () => {
  const { GET } = await import("../app/api/store-session/route");
  const previousFetch = globalThis.fetch;
  const previousMode = process.env.NEXT_PUBLIC_USE_MOCKS;
  process.env.NEXT_PUBLIC_USE_MOCKS = "false";
  try {
    for (const networkFailure of [false, true]) {
      globalThis.fetch = async () => {
        if (networkFailure) throw new TypeError("synthetic network failure");
        return Response.json(
          { error: { code: "UNAUTHENTICATED", message: "already rotated" } },
          { status: 401 },
        );
      };
      const req = new NextRequest("https://admin.example.test/api/store-session", {
        headers: {
          cookie: `ln_admin_store_access=synthetic-late-expired; ln_admin_store_refresh=synthetic-late-${networkFailure}-refresh`,
        },
      });
      const response = await GET(req);
      assert.equal(response.status, networkFailure ? 502 : 401);
      assert.equal(response.headers.has("set-cookie"), false);
      assert.equal(response.cookies.getAll().length, 0);
      ApiError.parse(await response.json());
    }
  } finally {
    globalThis.fetch = previousFetch;
    if (previousMode === undefined) Reflect.deleteProperty(process.env, "NEXT_PUBLIC_USE_MOCKS");
    else process.env.NEXT_PUBLIC_USE_MOCKS = previousMode;
  }
});
