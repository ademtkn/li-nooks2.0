import assert from "node:assert/strict";
import { test } from "node:test";
import {
  AdminStoreListSchema,
  STORE_STORAGE_KEY,
  StoreRequestError,
  avatarAssets,
  createApiStore,
  createMockStore,
  createStoreSeed,
  parseStoreItemWrite,
} from "./store-items";

const draft = {
  name: "Synthetic Owl",
  kind: "avatar",
  price: 25,
  status: "active",
  imageKey: "avatars/paid/Bee.png",
};
function storage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
}
test("the catalog uses all sixteen original files, including the encoded space in Snow leopard", () => {
  const rows = createStoreSeed();
  assert.equal(rows.length, 16);
  assert.equal(rows.filter((row) => row.item.price === 0).length, 3);
  assert.equal(rows.filter((row) => row.item.price > 0).length, 13);
  assert.equal(new Set(avatarAssets.map((asset) => asset.imageKey)).size, 16);
  const snow = avatarAssets.find((asset) => asset.file === "Snow leopard.png");
  assert.ok(snow);
  assert.equal(
    new URL(snow.previewUrl, "http://localhost").searchParams.get("name"),
    "Snow leopard.png",
  );
  AdminStoreListSchema.parse({
    data: rows,
    meta: { page: 1, perPage: 100, total: 16, totalPages: 1 },
  });
});
test("admin writes strip child ownership flags and reject invalid price, status, type and unsafe image paths", () => {
  assert.deepEqual(
    parseStoreItemWrite({ ...draft, name: "  Synthetic Owl  ", owned: true, equipped: true }),
    draft,
  );
  for (const patch of [
    { name: " " },
    { price: -1 },
    { price: 1.5 },
    { price: Number.NaN },
    { status: "published" },
    { kind: "wallpaper" },
    { imageKey: "avatars/paid/../Bee.png" },
    { imageKey: "https://public.test/avatar.png" },
    { imageKey: "avatars/paid/not-registered.png" },
  ]) {
    assert.throws(() => parseStoreItemWrite({ ...draft, ...patch }), StoreRequestError);
  }
});
test("mock CRUD survives reload and archiving preserves identity and can be reversed by editing", async () => {
  const saved = storage();
  const first = createMockStore(saved);
  const created = await first.save(draft);
  assert.equal((await first.list()).length, 17);
  const second = createMockStore(saved);
  assert.equal(
    (await second.list()).find((row) => row.item.id === created.item.id)?.item.name,
    draft.name,
  );
  const edited = await second.save(
    { ...draft, name: "Synthetic Edited", price: 0 },
    created.item.id,
  );
  assert.equal(edited.item.id, created.item.id);
  assert.equal(edited.item.price, 0);
  await second.archive(created.item.id);
  const archived = (await createMockStore(saved).list()).find(
    (row) => row.item.id === created.item.id,
  );
  assert.equal(archived?.status, "inactive");
  await second.save({ ...draft, status: "active" }, created.item.id);
  assert.equal(
    (await second.list()).find((row) => row.item.id === created.item.id)?.status,
    "active",
  );
  const before = await second.list();
  await assert.rejects(second.save({ ...draft, price: -5 }));
  await assert.rejects(second.archive(99999));
  assert.deepEqual(await second.list(), before);
});
test("storage corruption falls back to the registry and unavailable storage retains in-memory writes", async () => {
  const corrupt = storage();
  corrupt.setItem(STORE_STORAGE_KEY, '[{"bad":true}]');
  assert.equal((await createMockStore(corrupt).list()).length, 16);
  const blocked = {
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("full");
    },
  };
  const service = createMockStore(blocked);
  const row = await service.save(draft);
  assert.ok((await service.list()).some((item) => item.item.id === row.item.id));
});
test("API service performs persistent create, patch and soft delete requests using the admin envelope", async () => {
  const calls: { url: string; init: RequestInit | undefined }[] = [];
  const row = createStoreSeed()[3];
  const fetcher: typeof fetch = async (input, init) => {
    calls.push({ url: String(input), init });
    if (init?.method === "DELETE") return new Response(null, { status: 204 });
    return Response.json(
      init?.method
        ? row
        : { data: [row], meta: { page: 1, perPage: 100, total: 1, totalPages: 1 } },
    );
  };
  const service = createApiStore(fetcher);
  assert.equal((await service.list())[0].item.id, row.item.id);
  await service.save(draft);
  await service.save({ ...draft, name: "Changed" }, row.item.id);
  await service.archive(row.item.id);
  assert.deepEqual(
    calls.map((call) => [call.url, call.init?.method ?? "GET"]),
    [
      ["/api/store-items", "GET"],
      ["/api/store-items", "POST"],
      [`/api/store-items/${row.item.id}`, "PATCH"],
      [`/api/store-items/${row.item.id}`, "DELETE"],
    ],
  );
  assert.deepEqual(JSON.parse(String(calls[1].init?.body)), draft);
  assert.ok(calls.every((call) => call.init?.credentials === "same-origin"));
  assert.ok(calls.every((call) => !(call.init?.headers as Record<string, string>).Authorization));
  assert.equal((calls[3].init?.headers as Record<string, string>)["Content-Type"], undefined);
  assert.equal(calls[3].init?.body, undefined);
});
test("API errors are rejected without inventing a successful local change", async () => {
  const unauthorized = createApiStore(async () =>
    Response.json({ error: { code: "UNAUTHENTICATED", message: "expired" } }, { status: 401 }),
  );
  await assert.rejects(
    unauthorized.save(draft),
    (error: unknown) => error instanceof StoreRequestError && error.code === "UNAUTHENTICATED",
  );
  const offline = createApiStore(async () => {
    throw new TypeError("offline");
  });
  await assert.rejects(
    offline.list(),
    (error: unknown) => error instanceof StoreRequestError && error.code === "OFFLINE",
  );
  const malformed = createApiStore(async () =>
    Response.json({
      data: [{ bad: true }],
      meta: { page: 1, perPage: 100, total: 1, totalPages: 1 },
    }),
  );
  await assert.rejects(malformed.list(), StoreRequestError);
});

test("API list follows pagination so catalog rows beyond the first page remain editable", async () => {
  const seed = createStoreSeed();
  const urls: string[] = [];
  const service = createApiStore(async (input) => {
    const url = String(input);
    urls.push(url);
    const page = url.includes("page=2") ? 2 : 1;
    return Response.json({
      data: page === 1 ? seed.slice(0, 8) : seed.slice(8),
      meta: { page, perPage: 8, total: 16, totalPages: 2 },
    });
  });
  assert.equal((await service.list()).length, 16);
  assert.deepEqual(urls, ["/api/store-items", "/api/store-items?page=2&perPage=8"]);
});
