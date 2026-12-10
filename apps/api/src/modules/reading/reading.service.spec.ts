import { BadRequestException, ForbiddenException, NotFoundException } from "@nestjs/common";
import type { KidsService } from "../kids/kids.service";
import { testKid, testParent } from "../kids/kids.test-fixtures";
import type { MediaService } from "../media/media.service";
import type { ReadingRepo } from "./reading.repo";
import { ReadingService } from "./reading.service";

jest.mock("../media/media.service", () => ({ MediaService: class MediaService {} }));

describe("ReadingService", () => {
  let service: ReadingService;
  let repo: jest.Mocked<Pick<ReadingRepo, "open" | "progress" | "complete" | "list" | "stats">>;
  let owned: jest.Mock;
  let sign: jest.Mock;

  beforeEach(() => {
    repo = {
      open: jest.fn().mockResolvedValue(7),
      progress: jest.fn().mockResolvedValue(undefined),
      complete: jest.fn().mockResolvedValue(undefined),
      list: jest.fn(),
      stats: jest.fn(),
    };
    owned = jest.fn().mockResolvedValue(testKid);
    sign = jest.fn((key: string) => `https://api.example.test/media/${key}?signature=synthetic`);
    service = new ReadingService(
      repo as unknown as ReadingRepo,
      { assertOwned: owned } as unknown as KidsService,
      { sign } as unknown as MediaService,
    );
  });

  it("opens a log only for the PIN-verified header child and owning parent", async () => {
    const input = { kidId: 1, bookId: 2, mode: "read" as const, source: "web" as const };
    await expect(service.open(input, testKid, testParent, "127.0.0.1")).resolves.toBe(7);
    expect(repo.open).toHaveBeenCalledWith(input, testKid, testParent.user.id, "127.0.0.1");
    await expect(service.open({ ...input, kidId: 2 }, testKid, testParent)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(repo.open).toHaveBeenCalledTimes(1);
  });

  it("rejects a forged child context belonging to another parent", async () => {
    await expect(
      service.progress(7, { lastPage: 1 }, { ...testKid, parentId: "foreign-parent" }, testParent),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(repo.progress).not.toHaveBeenCalled();
  });

  it("does not let teacher tokens perform reading writes", async () => {
    const teacher = { ...testParent, user: { ...testParent.user, role: "teacher" as const } };
    await expect(
      service.complete(7, { pagesRead: 4, secondsSpent: 60 }, testKid, teacher),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(repo.complete).not.toHaveBeenCalled();
  });

  it("returns zero granted rewards because completion only queues future reward processing", async () => {
    await expect(
      service.complete(7, { pagesRead: 4, secondsSpent: 60 }, testKid, testParent),
    ).resolves.toEqual({ pointsEarned: 0, coinsEarned: 0, newBadges: [] });
    expect(repo.complete).toHaveBeenCalledWith(
      7,
      { pagesRead: 4, secondsSpent: 60 },
      testKid,
      testParent.user.id,
      undefined,
    );
  });

  it("never acknowledges a queued reward when the transaction fails", async () => {
    repo.complete.mockRejectedValue(new Error("Synthetic transaction rollback"));
    await expect(
      service.complete(7, { pagesRead: 4, secondsSpent: 60 }, testKid, testParent),
    ).rejects.toThrow("Synthetic transaction rollback");
  });

  it("checks parent ownership before reading logs or statistics", async () => {
    owned.mockRejectedValue(new NotFoundException());
    await expect(service.list(2, { page: 1, perPage: 20 }, testParent)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(service.stats(2, testParent)).rejects.toBeInstanceOf(NotFoundException);
    expect(repo.list).not.toHaveBeenCalled();
    expect(repo.stats).not.toHaveBeenCalled();
  });

  it("signs each reading-log cover and exposes only the contract's fields", async () => {
    repo.list.mockResolvedValue({
      total: 1,
      data: [
        {
          title: "Synthetic Book",
          coverKey: "cover.png",
          log: {
            id: 7,
            kidId: 1,
            bookId: 2,
            mode: "read",
            source: "web",
            pagesRead: 4,
            secondsSpent: 60,
            completed: true,
            startedAt: new Date("2026-01-01T00:00:00Z"),
            finishedAt: new Date("2026-01-01T00:01:00Z"),
            classId: null,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        },
      ],
    });
    const result = await service.list(1, { page: 1, perPage: 20 }, testParent);
    expect(sign).toHaveBeenCalledWith("cover.png");
    expect(result.data[0].coverUrl).toContain("signature=synthetic");
    expect(result.data[0]).not.toHaveProperty("kidId");
    expect(result.data[0]).not.toHaveProperty("classId");
    expect(result.meta.total).toBe(1);
  });

  it("does not query serial ID or pagination values that overflow PostgreSQL storage", async () => {
    await expect(
      service.open(
        { kidId: 1, bookId: 2_147_483_648, mode: "read", source: "web" },
        testKid,
        testParent,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.list(1, { page: Number.MAX_SAFE_INTEGER, perPage: 100 }, testParent),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(repo.open).not.toHaveBeenCalled();
    expect(repo.list).not.toHaveBeenCalled();
  });
});
