import assert from "node:assert/strict";
import { test } from "node:test";
import { BookPage, BookSummary, Id } from "@linooks/contracts";
import {
  MobileApiError,
  type TransportContext,
  createAttemptKey,
  createMobileTransport,
} from "./api-core";

const bookSchema = BookSummary.pick({ id: true, title: true });
const book = { id: 14, title: "Synthetic transport fixture" };
function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  let reject: (error: unknown) => void = () => {};
  const promise = new Promise<T>((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return { promise, resolve, reject };
}
function harness(fetcher: typeof fetch) {
  let state: TransportContext = {
    epoch: 7,
    locale: "ru",
    accessToken: "synthetic-access",
    kidId: 31,
    verified: true,
  };
  let expired = 0;
  let rejected = 0;
  const request = createMobileTransport({
    baseUrl: "https://api.example.test/api/v1/",
    context: () => ({ ...state }),
    fetcher,
    expire: () => {
      expired++;
      state = { ...state, epoch: state.epoch + 1, accessToken: null, kidId: null, verified: false };
    },
    rejectChild: () => {
      rejected++;
      state = { ...state, epoch: state.epoch + 1, kidId: null, verified: false };
    },
  });
  return {
    request,
    set: (next: Partial<TransportContext>) => {
      state = { ...state, ...next };
    },
    state: () => state,
    expired: () => expired,
    rejected: () => rejected,
  };
}
const apiError =
  (code: string, kind = "api") =>
  (error: unknown) =>
    error instanceof MobileApiError && error.code === code && error.kind === kind;

test("transport sends bearer, child proof context, locale and idempotency only in headers", async () => {
  const calls: { url: string; init?: RequestInit }[] = [];
  const client = harness(async (input, init) => {
    calls.push({ url: String(input), init });
    return Response.json({ logId: 24 });
  });
  const body = { kidId: 31, bookId: 14, mode: "read", source: "app" };
  const key = "00000000-0000-4000-8000-000000000014";
  const result = await client.request(BookPage.pick({}).extend({ logId: Id }), "/logs/open", {
    method: "POST",
    child: true,
    body,
    attemptKey: key,
  });
  assert.deepEqual(result, { logId: 24 });
  assert.equal(calls[0].url, "https://api.example.test/api/v1/logs/open");
  assert.doesNotMatch(calls[0].url, /synthetic-access|kidId|Idempotency/);
  const headers = new Headers(calls[0].init?.headers);
  assert.equal(headers.get("Authorization"), "Bearer synthetic-access");
  assert.equal(headers.get("X-Kid-Id"), "31");
  assert.equal(headers.get("Accept-Language"), "ru");
  assert.equal(headers.get("Content-Type"), "application/json");
  assert.equal(headers.get("Idempotency-Key"), key);
  assert.equal(calls[0].init?.method, "POST");
  assert.deepEqual(JSON.parse(String(calls[0].init?.body)), body);
  assert.equal(calls[0].init?.cache, "no-store");
  assert.equal(calls[0].init?.credentials, "omit");
  assert.equal(calls[0].init?.redirect, "error");
  assert.equal(calls[0].init?.referrerPolicy, "no-referrer");
  assert.ok(calls[0].init?.signal instanceof AbortSignal);
});
test("anonymous requests never inherit an existing bearer or selected child", async () => {
  let headers = new Headers();
  const client = harness(async (_input, init) => {
    headers = new Headers(init?.headers);
    return Response.json(book);
  });
  assert.deepEqual(await client.request(bookSchema, "/auth/login", { anonymous: true }), book);
  assert.equal(headers.get("Authorization"), null);
  assert.equal(headers.get("X-Kid-Id"), null);
  assert.equal(headers.get("Content-Type"), null);
  assert.equal(headers.get("Accept-Language"), "ru");
});
test("missing bearer or unverified/missing child proof rejects before any network request", async () => {
  let calls = 0;
  const client = harness(async () => {
    calls++;
    return Response.json(book);
  });
  client.set({ accessToken: null });
  await assert.rejects(client.request(bookSchema, "/books/14"), apiError("UNAUTHENTICATED"));
  client.set({ accessToken: "synthetic-access", verified: false });
  await assert.rejects(
    client.request(bookSchema, "/books/14/pages", { child: true }),
    apiError("FORBIDDEN"),
  );
  client.set({ verified: true, kidId: null });
  await assert.rejects(
    client.request(bookSchema, "/books/14/pages", { child: true }),
    apiError("FORBIDDEN"),
  );
  assert.equal(calls, 0);
  assert.equal(client.expired(), 0);
  assert.equal(client.rejected(), 0);
});
test("paths cannot change origin or smuggle header delimiters", async () => {
  let calls = 0;
  const client = harness(async () => {
    calls++;
    return Response.json(book);
  });
  for (const path of [
    "https://outside.example.test/",
    "//outside.example.test/",
    "/books\\outside",
    "/books\r\nX-Synthetic: value",
  ])
    await assert.rejects(client.request(bookSchema, path), apiError("VALIDATION_ERROR"));
  assert.equal(calls, 0);
});
test("current 401 expires authentication, child 403 invalidates proof, and other 403 keeps the parent", async () => {
  const unauthorized = harness(async () =>
    Response.json(
      { error: { code: "INTERNAL", message: "Synthetic private diagnostic" } },
      { status: 401 },
    ),
  );
  await assert.rejects(
    unauthorized.request(bookSchema, "/books/14", { child: true }),
    apiError("UNAUTHENTICATED"),
  );
  assert.equal(unauthorized.expired(), 1);
  assert.equal(unauthorized.rejected(), 0);
  assert.equal(unauthorized.state().accessToken, null);
  const forbidden = harness(async () =>
    Response.json(
      { error: { code: "FORBIDDEN", message: "Synthetic private diagnostic" } },
      { status: 403 },
    ),
  );
  await assert.rejects(
    forbidden.request(bookSchema, "/books/14/pages", { child: true }),
    apiError("FORBIDDEN"),
  );
  assert.equal(forbidden.rejected(), 1);
  assert.equal(forbidden.expired(), 0);
  assert.equal(forbidden.state().verified, false);
  assert.equal(forbidden.state().accessToken, "synthetic-access");
  const adult = harness(async () =>
    Response.json(
      { error: { code: "FORBIDDEN", message: "Synthetic diagnostic" } },
      { status: 403 },
    ),
  );
  await assert.rejects(adult.request(bookSchema, "/reports"), apiError("FORBIDDEN"));
  assert.equal(adult.rejected(), 0);
  assert.equal(adult.expired(), 0);
  const anonymous = harness(async () => new Response(null, { status: 401 }));
  await assert.rejects(
    anonymous.request(bookSchema, "/auth/login", { anonymous: true }),
    apiError("UNAUTHENTICATED"),
  );
  assert.equal(anonymous.expired(), 0);
});
test("late success and authorization failures cannot cross an epoch or revoke the new profile", async () => {
  for (const status of [200, 401, 403]) {
    const response = deferred<Response>();
    const client = harness(() => response.promise);
    const pending = client.request(bookSchema, "/books/14/pages", { child: true });
    client.set({ epoch: 8, kidId: 32, verified: true });
    response.resolve(
      Response.json(
        status === 200 ? book : { error: { code: "FORBIDDEN", message: "Synthetic old response" } },
        { status },
      ),
    );
    await assert.rejects(pending, apiError("UNAUTHENTICATED", "context"));
    assert.equal(client.expired(), 0);
    assert.equal(client.rejected(), 0);
    assert.equal(client.state().kidId, 32);
    assert.equal(client.state().verified, true);
  }
});
test("epoch is rechecked after both successful JSON and error JSON finish reading", async () => {
  for (const status of [200, 403]) {
    const body = deferred<unknown>();
    const started = deferred<void>();
    const response = new Response(null, { status });
    Object.defineProperty(response, "json", {
      value: () => {
        started.resolve();
        return body.promise;
      },
    });
    const client = harness(async () => response);
    const pending = client.request(bookSchema, "/books/14/pages", { child: true });
    await started.promise;
    client.set({ epoch: 8, kidId: 32 });
    body.resolve(
      status === 200 ? book : { error: { code: "FORBIDDEN", message: "Synthetic old response" } },
    );
    await assert.rejects(pending, apiError("UNAUTHENTICATED", "context"));
    assert.equal(client.expired(), 0);
    assert.equal(client.rejected(), 0);
  }
});
test("a stale network or invalid-JSON rejection is a context change, not a new profile's error", async () => {
  const network = deferred<Response>();
  const client = harness(() => network.promise);
  const pending = client.request(bookSchema, "/books/14");
  client.set({ epoch: 8, kidId: 32 });
  network.reject(new TypeError("Synthetic connection ended"));
  await assert.rejects(pending, apiError("UNAUTHENTICATED", "context"));
  const body = deferred<unknown>();
  const started = deferred<void>();
  const response = new Response(null, { status: 200 });
  Object.defineProperty(response, "json", {
    value: () => {
      started.resolve();
      return body.promise;
    },
  });
  const invalid = harness(async () => response);
  const reading = invalid.request(bookSchema, "/books/14");
  await started.promise;
  invalid.set({ epoch: 8, kidId: 32 });
  body.reject(new SyntaxError("Synthetic truncated JSON"));
  await assert.rejects(reading, apiError("UNAUTHENTICATED", "context"));
});
test("malformed successes and offline failures cannot manufacture contract data or expire a valid session", async () => {
  for (const response of [
    Response.json({ id: "wrong", title: "Synthetic fixture" }),
    new Response("not JSON", { status: 200 }),
  ]) {
    const client = harness(async () => response);
    await assert.rejects(client.request(bookSchema, "/books/14"), apiError("INTERNAL", "response"));
    assert.equal(client.expired(), 0);
    assert.equal(client.rejected(), 0);
  }
  const offline = harness(async () => {
    throw new TypeError("Synthetic offline");
  });
  await assert.rejects(offline.request(bookSchema, "/books/14"), apiError("INTERNAL", "offline"));
  assert.equal(offline.expired(), 0);
  assert.equal(offline.rejected(), 0);
});
test("204 returns void without parsing JSON, but a late 204 is still rejected", async () => {
  let parses = 0;
  const schema = {
    parse: () => {
      parses++;
      return 9;
    },
  };
  const client = harness(async () => new Response(null, { status: 204 }));
  assert.equal(
    await client.request(schema, "/logs/24/progress", { method: "PATCH", child: true }),
    undefined,
  );
  assert.equal(parses, 0);
  const deferredResponse = deferred<Response>();
  const stale = harness(() => deferredResponse.promise);
  const pending = stale.request(schema, "/logs/24/progress", { method: "PATCH", child: true });
  stale.set({ epoch: 8 });
  deferredResponse.resolve(new Response(null, { status: 204 }));
  await assert.rejects(pending, apiError("UNAUTHENTICATED", "context"));
  assert.equal(parses, 0);
});
test("attempt keys are unique RFC4122 v4 identifiers with crypto and the native non-secret fallback", () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "crypto");
  const random = Math.random;
  const pattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
  let sequence = 0;
  try {
    Object.defineProperty(globalThis, "crypto", {
      configurable: true,
      value: {
        getRandomValues: (bytes: Uint8Array) => {
          bytes.fill(0);
          new DataView(bytes.buffer).setUint32(0, ++sequence);
          return bytes;
        },
      },
    });
    const secure = Array.from({ length: 512 }, createAttemptKey);
    assert.equal(sequence, 512);
    assert.equal(new Set(secure).size, 512);
    assert.ok(secure.every((key) => pattern.test(key)));
    Object.defineProperty(globalThis, "crypto", { configurable: true, value: undefined });
    Math.random = () => 0;
    const fallback = Array.from({ length: 512 }, createAttemptKey);
    assert.equal(new Set(fallback).size, 512);
    assert.ok(fallback.every((key) => pattern.test(key)));
  } finally {
    Math.random = random;
    if (descriptor) Object.defineProperty(globalThis, "crypto", descriptor);
    else Reflect.deleteProperty(globalThis, "crypto");
  }
});
