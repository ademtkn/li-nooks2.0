import { CreateKidRequest, UpdateKidRequest } from "@linooks/contracts";
import { BadRequestException, ForbiddenException, NotFoundException } from "@nestjs/common";
import type { PasswordService } from "../auth/password.service";
import type { MediaService } from "../media/media.service";
import type { KidsRepo } from "./kids.repo";
import { KidsService } from "./kids.service";
import { testKid, testParent } from "./kids.test-fixtures";

jest.mock("../media/media.service", () => ({ MediaService: class MediaService {} }));

describe("KidsService", () => {
  const profile = {
    kid: testKid,
    levelCode: "L1",
    avatarKey: "avatar.png",
    wallpaperKey: null,
    streakDays: 2,
  };
  let service: KidsService;
  let repo: jest.Mocked<
    Pick<
      KidsRepo,
      | "findOwned"
      | "findLevel"
      | "findAvatar"
      | "findClass"
      | "profile"
      | "list"
      | "create"
      | "update"
    >
  >;
  let passwords: jest.Mocked<Pick<PasswordService, "hash">>;

  beforeEach(() => {
    repo = {
      findOwned: jest.fn().mockResolvedValue(testKid),
      findLevel: jest.fn().mockResolvedValue({ id: 1, code: "L1" }),
      findAvatar: jest.fn().mockResolvedValue({ id: 2, kind: "avatar", price: 0 }),
      findClass: jest.fn().mockResolvedValue({ id: 1 }),
      profile: jest.fn().mockResolvedValue(profile),
      list: jest.fn().mockResolvedValue({ data: [profile], total: 1 }),
      create: jest.fn().mockResolvedValue(1),
      update: jest.fn().mockResolvedValue(undefined),
    };
    passwords = { hash: jest.fn().mockResolvedValue(testKid.pinHash) };
    const media = {
      signNullable: (key: string | null) =>
        key ? `https://api.example.test/media/${key}?signature=synthetic` : null,
    };
    service = new KidsService(
      repo as unknown as KidsRepo,
      passwords as unknown as PasswordService,
      media as unknown as MediaService,
    );
  });

  it("creates a child under the authenticated parent with a PIN hash only", async () => {
    const input = CreateKidRequest.parse({
      name: "Synthetic Reader",
      birthYear: 2020,
      pin: "1234",
      parentId: "foreign-parent",
      coinsBalance: 999,
    });
    const result = await service.create(input, testParent, "127.0.0.1");
    expect(passwords.hash).toHaveBeenCalledWith("1234");
    expect(repo.create).toHaveBeenCalledWith(
      {
        parentId: testParent.user.id,
        name: input.name,
        birthYear: 2020,
        levelId: 1,
        pinHash: testKid.pinHash,
      },
      "127.0.0.1",
    );
    expect(repo.create.mock.calls[0][0]).not.toHaveProperty("pin");
    expect(result).not.toHaveProperty("pinHash");
    expect(result).not.toHaveProperty("parentId");
    expect(result.avatarUrl).toContain("signature=synthetic");
    expect(result.wallpaperUrl).toBeNull();
  });

  it("lists only the current parent's active children with contract metadata", async () => {
    const result = await service.list(testParent, { page: 1, perPage: 20 });
    expect(repo.list).toHaveBeenCalledWith(testParent.user.id, { page: 1, perPage: 20 });
    expect(result.meta).toEqual({ page: 1, perPage: 20, total: 1, totalPages: 1 });
    expect(result.data[0].streakDays).toBe(2);
    expect(JSON.stringify(result)).not.toContain(testKid.pinHash);
  });

  it("checks ownership before a PIN update and invalidates the stored hash version", async () => {
    await service.update(
      1,
      UpdateKidRequest.parse({ pin: "4321", parentId: "foreign" }),
      testParent,
    );
    expect(repo.findOwned).toHaveBeenCalledWith(1, testParent.user.id);
    expect(passwords.hash).toHaveBeenCalledWith("4321");
    expect(repo.update).toHaveBeenCalledWith(
      1,
      testParent.user.id,
      { pinHash: testKid.pinHash },
      undefined,
    );
  });

  it("does not reveal or modify another parent's child", async () => {
    repo.findOwned.mockResolvedValue(undefined);
    await expect(
      service.update(1, { name: "Synthetic Change" }, testParent),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(repo.update).not.toHaveBeenCalled();
    expect(passwords.hash).not.toHaveBeenCalled();
  });

  it("rejects parent operations from a teacher principal", async () => {
    const teacher = { ...testParent, user: { ...testParent.user, role: "teacher" as const } };
    await expect(service.list(teacher, { page: 1, perPage: 20 })).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    await expect(service.assertOwned(1, teacher)).rejects.toBeInstanceOf(ForbiddenException);
    expect(repo.list).not.toHaveBeenCalled();
    expect(repo.findOwned).not.toHaveBeenCalled();
  });

  it("does not equip a paid avatar without store ownership", async () => {
    repo.findAvatar.mockResolvedValue({ id: 2, price: 30 } as Awaited<
      ReturnType<KidsRepo["findAvatar"]>
    >);
    await expect(service.update(1, { avatarId: 2 }, testParent)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(repo.update).not.toHaveBeenCalled();
  });

  it("rejects missing levels and class codes before persistence", async () => {
    repo.findLevel.mockResolvedValue(undefined);
    await expect(service.update(1, { levelCode: "missing" }, testParent)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    repo.findClass.mockResolvedValue(undefined);
    await expect(service.update(1, { classCode: "MISSING" }, testParent)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(repo.update).not.toHaveBeenCalled();
  });

  it("rejects storage-overflow IDs and pagination before querying", async () => {
    await expect(service.assertOwned(2_147_483_648, testParent)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(
      service.list(testParent, { page: Number.MAX_SAFE_INTEGER, perPage: 100 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(repo.findOwned).not.toHaveBeenCalled();
    expect(repo.list).not.toHaveBeenCalled();
  });
});
