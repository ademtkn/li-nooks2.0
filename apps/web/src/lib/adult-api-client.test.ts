import assert from "node:assert/strict";
import test from "node:test";
import { AuthUser, LoginResponse } from "@linooks/contracts";
import { AdultApiError, createAdultApiClient } from "./adult-api-client";
import { createPricingApi } from "./pricing-api";
import { createReportsApi } from "./reports-api";

const parent = LoginResponse.parse({
  accessToken: "synthetic-adult-access",
  refreshToken: "synthetic-adult-refresh",
  user: {
    id: "00000000-0000-4000-8000-000000000031",
    role: "parent",
    name: "Synthetic adult",
    email: null,
    locale: "en",
  },
});
const nextParent = LoginResponse.parse({
  accessToken: "synthetic-next-adult-access",
  refreshToken: "synthetic-next-adult-refresh",
  user: {
    ...parent.user,
    id: "00000000-0000-4000-8000-000000000032",
    name: "Synthetic next adult",
  },
});
const credentials = { username: "synthetic-adult", password: "synthetic-password" };
type Call = { url: string; init: RequestInit; headers: Headers; body: unknown };
function json(value: unknown, status = 200) {
  return Response.json(value, { status });
}
function harness(handler?: (call: Call) => Response | Promise<Response> | undefined) {
  const calls: Call[] = [];
  const fetcher: typeof fetch = async (input, init = {}) => {
    const call = {
      url: String(input),
      init,
      headers: new Headers(init.headers),
      body: typeof init.body === "string" ? JSON.parse(init.body) : undefined,
    };
    calls.push(call);
    const custom = handler?.(call);
    if (custom) return custom;
    if (call.url.endsWith("/auth/login")) return json(parent);
    if (call.url.endsWith("/auth/logout")) return new Response(null, { status: 204 });
    return json({ ok: true });
  };
  const client = createAdultApiClient({ baseUrl: "https://api.example.test/api/v1/", fetcher });
  return { client, calls };
}
const hasError = (code: string, kind?: string) => (error: unknown) =>
  error instanceof AdultApiError && error.code === code && (!kind || error.kind === kind);

test("adult session remains private tab memory; snapshots expose only shared AuthUser data and no credentials", async () => {
  const { client, calls } = harness();
  let updates = 0;
  const unsubscribe = client.subscribe(() => {
    updates++;
  });
  await assert.rejects(client.request("/subscriptions/me", "en"), hasError("UNAUTHENTICATED"));
  assert.equal(calls.length, 0);
  await client.signIn(credentials, "ky");
  const snapshot = client.getSnapshot();
  assert.deepEqual(AuthUser.parse(snapshot.user), parent.user);
  assert.doesNotMatch(
    JSON.stringify(snapshot),
    /synthetic-adult-access|synthetic-adult-refresh|synthetic-password/,
  );
  assert.equal(client.getServerSnapshot().user, null);
  assert.equal(client.getServerSnapshot().revision, 0);
  assert.equal(harness().client.getSnapshot().user, null);
  assert.ok(updates >= 2);
  unsubscribe();
  const before = updates;
  client.clear();
  assert.equal(updates, before);
});
test("authenticated adult calls use bearer headers, locale and JSON body without child scope or URL credentials", async () => {
  const { client, calls } = harness();
  client.acceptSession(parent);
  await client.request("/reports", "ru", {
    method: "POST",
    body: { period: { preset: "week" }, metrics: ["books_read"] },
  });
  const call = calls.at(-1);
  assert.ok(call);
  assert.equal(call.url, "https://api.example.test/api/v1/reports");
  assert.equal(call.headers.get("Authorization"), `Bearer ${parent.accessToken}`);
  assert.equal(call.headers.get("Accept-Language"), "ru");
  assert.equal(call.headers.get("Content-Type"), "application/json");
  assert.equal(call.headers.get("X-Kid-Id"), null);
  assert.equal(call.init.cache, "no-store");
  assert.equal(call.init.credentials, "omit");
  assert.equal(call.init.redirect, "error");
  assert.equal(call.init.referrerPolicy, "no-referrer");
  assert.doesNotMatch(call.url, /synthetic-adult-access|synthetic-adult-refresh/);
});
test("a protected 401 clears the RAM session and requires a visible new login instead of preserving stale access", async () => {
  const { client, calls } = harness(() =>
    json({ error: { code: "UNAUTHENTICATED", message: "private server detail" } }, 401),
  );
  client.acceptSession(parent);
  await assert.rejects(client.request("/subscriptions/me", "en"), hasError("UNAUTHENTICATED"));
  assert.equal(client.getSnapshot().user, null);
  assert.equal(client.getSnapshot().expired, true);
  const count = calls.length;
  await assert.rejects(client.request("/reports", "en"), hasError("UNAUTHENTICATED"));
  assert.equal(calls.length, count);
});
test("public plan reads omit an existing bearer and a public 401 does not clear an unrelated private session", async () => {
  const { client, calls } = harness(() =>
    json({ error: { code: "UNAUTHENTICATED", message: "public failure" } }, 401),
  );
  client.acceptSession(parent);
  await assert.rejects(
    client.request("/plans", "en", { anonymous: true }),
    hasError("UNAUTHENTICATED"),
  );
  assert.equal(calls[0].headers.has("Authorization"), false);
  assert.equal(client.getSnapshot().user?.id, parent.user.id);
  assert.equal(client.getSnapshot().expired, false);
});
test("late successful and unauthorized response bodies from an older session cannot overwrite or clear a newer login", async () => {
  for (const status of [200, 401]) {
    let release: (value: unknown) => void = () => {};
    let started = () => {};
    const reading = new Promise<void>((resolve) => {
      started = resolve;
    });
    const body = new Promise<unknown>((resolve) => {
      release = resolve;
    });
    const response = new Response(null, { status });
    response.json = async () => {
      started();
      return body;
    };
    const { client } = harness(() => response);
    client.acceptSession(parent);
    const pending = client.request("/subscriptions/me", "en").catch((error: unknown) => error);
    await reading;
    client.acceptSession(nextParent);
    release(
      status === 401 ? { error: { code: "UNAUTHENTICATED", message: "old session" } } : { id: 1 },
    );
    const error = await pending;
    assert.ok(hasError("UNAUTHENTICATED", "context")(error));
    assert.equal(client.getSnapshot().user?.id, nextParent.user.id);
    assert.equal(client.getSnapshot().expired, false);
  }
});
test("a delayed old logout cannot clear a newly authenticated adult session", async () => {
  let release: (value: Response) => void = () => {};
  const { client } = harness((call) => {
    if (call.url.endsWith("/auth/logout"))
      return new Promise<Response>((resolve) => {
        release = resolve;
      });
    if (call.url.endsWith("/auth/login")) return json(nextParent);
  });
  client.acceptSession(parent);
  const signingOut = client.signOut("en").catch((error: unknown) => error);
  await client.signIn(credentials, "ru");
  release(new Response(null, { status: 204 }));
  assert.ok(hasError("UNAUTHENTICATED", "context")(await signingOut));
  assert.equal(client.getSnapshot().user?.id, nextParent.user.id);
});
test("offline, malformed JSON and contract error responses stay explicit without exposing server messages", async () => {
  for (const mode of ["offline", "malformed", "forbidden"]) {
    const { client } = harness(() => {
      if (mode === "offline") throw new TypeError("synthetic socket offline");
      if (mode === "malformed") return new Response("not JSON");
      return json(
        { error: { code: "FORBIDDEN", message: "sensitive private backend detail" } },
        403,
      );
    });
    client.acceptSession(parent);
    await assert.rejects(client.request("/reports", "en"), (error: unknown) => {
      assert.ok(error instanceof AdultApiError);
      assert.equal(
        error.kind,
        mode === "offline" ? "offline" : mode === "malformed" ? "response" : "api",
      );
      assert.doesNotMatch(error.message, /sensitive|backend|socket/);
      return true;
    });
    assert.equal(client.getSnapshot().user?.id, parent.user.id);
  }
});
test("LoginResponse validates adult roles and discards uncontracted user fields before publishing a session", async () => {
  const { client } = harness();
  for (const role of ["parent", "teacher", "deputy", "admin"] as const) {
    client.acceptSession({ ...parent, user: { ...parent.user, role } });
    assert.equal(client.getSnapshot().user?.role, role);
  }
  client.acceptSession({
    ...parent,
    user: { ...parent.user, role: "admin", passwordHash: "uncontracted-secret-field" },
  } as unknown as LoginResponse);
  assert.doesNotMatch(
    JSON.stringify(client.getSnapshot()),
    /passwordHash|uncontracted-secret-field/,
  );
  assert.throws(() =>
    client.acceptSession({
      ...parent,
      user: { ...parent.user, role: "kid" },
    } as unknown as LoginResponse),
  );
  assert.equal(client.getSnapshot().user?.role, "admin");
  const bad = harness((call) =>
    call.url.endsWith("/auth/login")
      ? json({ ...parent, user: { ...parent.user, role: "kid" } })
      : undefined,
  );
  await assert.rejects(bad.client.signIn(credentials, "en"), hasError("INTERNAL", "response"));
  assert.equal(bad.client.getSnapshot().user, null);
});
test("pricing and reports adapters keep shared request bodies and parse real role-scoped server DTOs through the RAM transport", async () => {
  const plan = {
    id: 7,
    name: "Synthetic paid access",
    tier: "individual",
    price: 25,
    currency: "KGS",
    durationDays: 30,
    features: ["Synthetic feature"],
  };
  const subscription = {
    id: 8,
    plan,
    tier: "individual",
    status: "active",
    startedAt: "2026-12-11T00:00:00Z",
    expiresAt: null,
    autoRenew: false,
    source: "manual",
  };
  const report = {
    title: "Synthetic classroom",
    period: { from: "2026-12-01", to: "2026-12-11" },
    rows: [],
    totals: { books_read: 0 },
  };
  const { client, calls } = harness((call) => {
    if (call.url.endsWith("/subscriptions/me")) return json(subscription);
    if (call.url.endsWith("/reports")) return json(report);
  });
  client.acceptSession({ ...parent, user: { ...parent.user, role: "teacher" } });
  const reports = createReportsApi(client.request);
  assert.deepEqual(
    await reports.generate({ period: { preset: "week" }, metrics: ["books_read"] }, "ky"),
    report,
  );
  assert.deepEqual(calls.at(-1)?.body, {
    period: { preset: "week" },
    groupBy: "day",
    metrics: ["books_read"],
  });
  assert.equal(calls.at(-1)?.headers.get("Authorization"), `Bearer ${parent.accessToken}`);
  client.acceptSession(parent);
  assert.equal((await createPricingApi(client).current("en"))?.id, 8);
  assert.equal(calls.at(-1)?.headers.get("X-Kid-Id"), null);
  const before = calls.length;
  await assert.rejects(reports.generate({ period: { preset: "week" }, metrics: [] }, "en"));
  assert.equal(calls.length, before);
});
test("external and protocol-relative request paths are rejected before any bearer can leave the configured API", async () => {
  const { client, calls } = harness();
  client.acceptSession(parent);
  for (const path of ["https://evil.example/data", "//evil.example/data", "relative/path"])
    await assert.rejects(client.request(path, "en"), hasError("VALIDATION_ERROR"));
  assert.equal(calls.length, 0);
});
