import { createHash } from "node:crypto";
import { ForbiddenException, UnauthorizedException } from "@nestjs/common";
import type { RedisService } from "../../infrastructure/redis.service";
import type { AuditService } from "../audit/audit.service";
import type { PasswordService } from "../auth/password.service";
import { KidPinService } from "./kid-pin.service";
import type { KidsService } from "./kids.service";
import { testKid, testParent } from "./kids.test-fixtures";

jest.mock("../media/media.service", () => ({ MediaService: class MediaService {} }));

describe("KidPinService", () => {
  let service: KidPinService;
  let verify: jest.Mock;
  let set: jest.Mock;
  let record: jest.Mock;
  let stored: Map<string, string>;
  const now = Date.now();

  beforeEach(() => {
    jest.spyOn(Date, "now").mockReturnValue(now);
    stored = new Map();
    verify = jest.fn().mockResolvedValue(true);
    set = jest.fn(async (key: string, value: string) => {
      stored.set(key, value);
      return "OK";
    });
    record = jest.fn().mockResolvedValue(undefined);
    const kids = { assertOwned: jest.fn().mockResolvedValue(testKid) };
    const redis = { client: { set, get: jest.fn(async (key: string) => stored.get(key) ?? null) } };
    service = new KidPinService(
      kids as unknown as KidsService,
      { verify } as unknown as PasswordService,
      redis as unknown as RedisService,
      { record } as unknown as AuditService,
    );
  });

  afterEach(() => jest.restoreAllMocks());

  it("binds the current parent, session and child without storing the PIN or Argon hash", async () => {
    await service.unlock({ kidId: 1, pin: "1234" }, testParent);
    expect(verify).toHaveBeenCalledWith("1234", testKid.pinHash);
    expect(set).toHaveBeenCalledWith(
      `linooks:kid-pin:${testParent.user.id}:${testParent.sessionId}:1`,
      createHash("sha256").update(testKid.pinHash).digest("hex"),
      "EX",
      900,
    );
    expect(JSON.stringify(set.mock.calls)).not.toContain("1234");
    expect(JSON.stringify(set.mock.calls)).not.toContain(testKid.pinHash);
    await expect(service.assertVerified(testKid, testParent)).resolves.toBeUndefined();
  });

  it("bounds the proof lifetime to the remaining access-token lifetime", async () => {
    await service.unlock(
      { kidId: 1, pin: "1234" },
      { ...testParent, expiresAt: new Date(now + 42_000).toISOString() },
    );
    expect(set.mock.calls[0][3]).toBe(42);
  });

  it("rejects an expired access lifetime before creating a proof", async () => {
    await expect(
      service.unlock(
        { kidId: 1, pin: "1234" },
        { ...testParent, expiresAt: new Date(now).toISOString() },
      ),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(set).not.toHaveBeenCalled();
  });

  it("does not create a proof for a wrong PIN and keeps audit data free of credentials", async () => {
    verify.mockResolvedValue(false);
    await expect(service.unlock({ kidId: 1, pin: "1234" }, testParent)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(set).not.toHaveBeenCalled();
    expect(record).toHaveBeenCalledWith(expect.objectContaining({ action: "auth.kid_pin_failed" }));
    expect(JSON.stringify(record.mock.calls)).not.toContain("1234");
    expect(JSON.stringify(record.mock.calls)).not.toContain(testKid.pinHash);
  });

  it("rejects proof reuse from another parent, session or child", async () => {
    await service.unlock({ kidId: 1, pin: "1234" }, testParent);
    await expect(
      service.assertVerified(testKid, { ...testParent, sessionId: "another-session" }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    await expect(
      service.assertVerified(testKid, {
        ...testParent,
        user: { ...testParent.user, id: "another-parent" },
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.assertVerified({ ...testKid, id: 2 }, testParent)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it("invalidates every old proof after a PIN-hash change", async () => {
    await service.unlock({ kidId: 1, pin: "1234" }, testParent);
    await expect(
      service.assertVerified({ ...testKid, pinHash: "$argon2id$new-synthetic-hash" }, testParent),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it("fails closed when proof storage is unavailable", async () => {
    set.mockRejectedValue(new Error("Synthetic Redis outage"));
    await expect(service.unlock({ kidId: 1, pin: "1234" }, testParent)).rejects.toThrow(
      "Synthetic Redis outage",
    );
    await expect(service.assertVerified(testKid, testParent)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
});
