import { randomUUID } from "node:crypto";
import { copyFile, mkdir, rm } from "node:fs/promises";
import { resolve } from "node:path";
import { ApiError, LoginResponse, listResponse } from "@linooks/contracts";
import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { eq, inArray } from "drizzle-orm";
import type { InjectOptions } from "fastify";
import { DatabaseService } from "../src/database/database.service";
import { auditLogs, storeItems } from "../src/database/schema";
import { QueueService } from "../src/infrastructure/queue.service";
import { MediaService } from "../src/modules/media/media.service";
import { AdminStoreItem } from "../src/modules/store/store.dto";
import { ContentFixture } from "./content-fixture";

describe("Store HTTP CRUD with PostgreSQL and signed media", () => {
  let app: NestFastifyApplication;
  let fixture: ContentFixture;
  let db: DatabaseService;
  let token: string;
  let parentToken: string;
  let createdId: number;
  const extraIds: number[] = [];
  const ip = "198.51.100.247";
  const directory = resolve(__dirname, "../.runtime/store-test", randomUUID());
  const previous = new Map(
    ["MEDIA_DIRECTORY", "MEDIA_STORAGE", "RATE_LIMIT_MAX", "RATE_LIMIT_AUTH_MAX"].map((key) => [
      key,
      process.env[key],
    ]),
  );
  const input = {
    name: "Synthetic CRUD Owl",
    kind: "avatar",
    price: 0,
    status: "active",
    imageKey: "avatars/free/image1.png",
  };
  const request = (options: InjectOptions) => app.inject({ remoteAddress: ip, ...options });
  const headers = () => ({ authorization: `Bearer ${token}` });

  beforeAll(async () => {
    process.env.MEDIA_DIRECTORY = directory;
    process.env.MEDIA_STORAGE = "local";
    process.env.RATE_LIMIT_MAX = "1000";
    process.env.RATE_LIMIT_AUTH_MAX = "100";
    const { createApplication } = await import("../src/application");
    app = await createApplication({ logger: false });
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
    db = app.get(DatabaseService);
    fixture = new ContentFixture(db, app.get(MediaService));
    await fixture.seed();
    await mkdir(directory, { recursive: true });
    await copyFile(
      resolve(__dirname, "../../../assets/avatars/free/image1.png"),
      resolve(directory, "avatar-free-image1.png"),
    );
    await copyFile(
      resolve(__dirname, "../../../assets/avatars/paid/Bee.png"),
      resolve(directory, "avatar-paid-bee.png"),
    );
    for (const role of ["admin", "parentA"] as const) {
      const response = await request({
        method: "POST",
        url: "/api/v1/auth/login",
        payload: { username: fixture.account(role).username, password: fixture.password },
      });
      expect(response.statusCode).toBe(200);
      const session = LoginResponse.parse(response.json());
      if (role === "admin") token = session.accessToken;
      else parentToken = session.accessToken;
    }
  });

  afterAll(async () => {
    try {
      if (db) {
        if (createdId) extraIds.push(createdId);
        if (extraIds.length) await db.db.delete(storeItems).where(inArray(storeItems.id, extraIds));
        await db.db.delete(auditLogs).where(eq(auditLogs.ip, ip));
        if (fixture) await fixture.cleanup(app.get(QueueService));
      }
    } finally {
      await app?.close();
      await rm(directory, { recursive: true, force: true });
      for (const [key, value] of previous) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
  });

  it("POST persists an avatar and serves only a short-lived signed image", async () => {
    const response = await request({
      method: "POST",
      url: "/api/v1/admin/store-items",
      headers: headers(),
      payload: input,
    });
    expect(response.statusCode).toBe(201);
    const result = AdminStoreItem.parse(response.json());
    createdId = result.item.id;
    expect(result).toMatchObject({
      status: "active",
      imageKey: input.imageKey,
      item: { name: input.name, price: 0 },
    });
    expect(result.item.imageUrl).toContain("signature=");
    const url = new URL(result.item.imageUrl);
    const image = await request({
      method: "GET",
      url: url.pathname + url.search,
      headers: { origin: "http://localhost:3000" },
    });
    expect(image.statusCode).toBe(200);
    expect(image.headers["cross-origin-resource-policy"]).toBe("cross-origin");
    expect((await request({ method: "GET", url: url.pathname })).statusCode).toBe(403);
    const [row] = await db.db.select().from(storeItems).where(eq(storeItems.id, createdId));
    expect(row.imageKey).toBe("avatar-free-image1.png");
  });

  it("GET lists persisted items with metadata across a new request", async () => {
    const response = await request({
      method: "GET",
      url: "/api/v1/admin/store-items?perPage=100",
      headers: headers(),
    });
    expect(response.statusCode).toBe(200);
    const result = listResponse(AdminStoreItem).parse(response.json());
    expect(result.data.some((row) => row.item.id === createdId)).toBe(true);
    expect(result.meta.total).toBeGreaterThan(0);
    expect(
      ApiError.safeParse(
        (
          await request({
            method: "GET",
            url: "/api/v1/admin/store-items?page=0",
            headers: headers(),
          })
        ).json(),
      ).success,
    ).toBe(true);
  });

  it("PATCH changes price, name, active state and the registered asset atomically", async () => {
    const response = await request({
      method: "PATCH",
      url: `/api/v1/admin/store-items/${createdId}`,
      headers: headers(),
      payload: {
        ...input,
        name: "Synthetic updated Bee",
        price: 120,
        imageKey: "avatars/paid/Bee.png",
      },
    });
    expect(response.statusCode).toBe(200);
    expect(AdminStoreItem.parse(response.json())).toMatchObject({
      item: { id: createdId, name: "Synthetic updated Bee", price: 120 },
      imageKey: "avatars/paid/Bee.png",
    });
    const [row] = await db.db.select().from(storeItems).where(eq(storeItems.id, createdId));
    expect(row).toMatchObject({ price: 120, imageKey: "avatar-paid-bee.png" });
    const rejected = await request({
      method: "PATCH",
      url: `/api/v1/admin/store-items/${createdId}`,
      headers: headers(),
      payload: { ...input, imageKey: "../../secret.png" },
    });
    expect(rejected.statusCode).toBe(400);
    const [unchanged] = await db.db.select().from(storeItems).where(eq(storeItems.id, createdId));
    expect(unchanged.price).toBe(120);
  });

  it("DELETE archives without removing references and is safe to repeat", async () => {
    for (let index = 0; index < 2; index++)
      expect(
        (
          await request({
            method: "DELETE",
            url: `/api/v1/admin/store-items/${createdId}`,
            headers: headers(),
          })
        ).statusCode,
      ).toBe(204);
    const [row] = await db.db.select().from(storeItems).where(eq(storeItems.id, createdId));
    expect(row.status).toBe("inactive");
    const audits = await db.db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.entityId, String(createdId)));
    expect(audits.filter((audit) => audit.action === "store.archive")).toHaveLength(1);
  });

  it("rejects anonymous/parent CRUD, forged fields, missing IDs and overflowing prices", async () => {
    for (const [authorization, status] of [
      [undefined, 401],
      [`Bearer ${parentToken}`, 403],
    ] as const) {
      const response = await request({
        method: "POST",
        url: "/api/v1/admin/store-items",
        headers: authorization ? { authorization } : {},
        payload: input,
      });
      expect(response.statusCode).toBe(status);
      expect(ApiError.safeParse(response.json()).success).toBe(true);
    }
    for (const payload of [
      { ...input, price: -1 },
      { ...input, price: 2_147_483_648 },
      { ...input, owned: true },
      { ...input, kind: "wallpaper" },
    ])
      expect(
        (
          await request({
            method: "POST",
            url: "/api/v1/admin/store-items",
            headers: headers(),
            payload,
          })
        ).statusCode,
      ).toBe(400);
    expect(
      (
        await request({
          method: "DELETE",
          url: "/api/v1/admin/store-items/2147483647",
          headers: headers(),
        })
      ).statusCode,
    ).toBe(404);
  });

  it("permits browser PATCH and quiz idempotency in CORS preflight", async () => {
    const response = await request({
      method: "OPTIONS",
      url: "/api/v1/logs/1/progress",
      headers: {
        origin: "http://localhost:3000",
        "access-control-request-method": "PATCH",
        "access-control-request-headers": "authorization,content-type,x-kid-id,idempotency-key",
      },
    });
    expect(response.statusCode).toBe(204);
    expect(response.headers["access-control-allow-methods"]).toContain("PATCH");
    expect(String(response.headers["access-control-allow-headers"]).toLowerCase()).toContain(
      "idempotency-key",
    );
  });
});
