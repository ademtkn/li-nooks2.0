import { BadRequestException, ForbiddenException, NotFoundException } from "@nestjs/common";
import type { KidsService } from "../kids/kids.service";
import { testKid, testParent } from "../kids/kids.test-fixtures";
import type { MediaService } from "../media/media.service";
import type { QuizzesRepo } from "./quizzes.repo";
import { QuizzesService } from "./quizzes.service";
import { syntheticSubmission } from "./quizzes.test-fixtures";

jest.mock("../media/media.service", () => ({ MediaService: class MediaService {} }));

describe("QuizzesService", () => {
  const repo = { submit: jest.fn(), list: jest.fn() };
  const owned = jest.fn();
  const sign = jest.fn(
    (key: string) => `https://api.example.test/media/${key}?signature=synthetic`,
  );
  let service: QuizzesService;
  beforeEach(() => {
    jest.resetAllMocks();
    sign.mockImplementation((key) => `https://api.example.test/media/${key}?signature=synthetic`);
    owned.mockResolvedValue(testKid);
    service = new QuizzesService(
      repo as unknown as QuizzesRepo,
      { assertOwned: owned } as unknown as KidsService,
      { sign } as unknown as MediaService,
    );
  });

  it("forbids teacher and mismatched parent contexts before calling the repository", async () => {
    await expect(
      service.submit(syntheticSubmission(), testKid, {
        ...testParent,
        user: { ...testParent.user, role: "teacher" },
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    await expect(
      service.submit(syntheticSubmission(), { ...testKid, parentId: "foreign" }, testParent),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(repo.submit).not.toHaveBeenCalled();
  });

  it("signs badge icons and strips all internal fields from the result", async () => {
    repo.submit.mockResolvedValue({
      attemptId: 9,
      scorePercent: 100,
      passed: true,
      correctCount: 2,
      totalQuestions: 2,
      pointsEarned: 10,
      coinsEarned: 5,
      isCorrect: true,
      newBadges: [
        {
          id: 3,
          title: "Synthetic badge",
          description: "Synthetic",
          iconKey: "badge.png",
          metric: "quizzes_passed",
          targetValue: 1,
        },
      ],
    });
    const result = await service.submit(
      syntheticSubmission(),
      testKid,
      testParent,
      "retry-1",
      "198.51.100.1",
    );
    expect(result.newBadges).toEqual([
      {
        id: 3,
        title: "Synthetic badge",
        description: "Synthetic",
        iconUrl: "https://api.example.test/media/badge.png?signature=synthetic",
      },
    ]);
    expect(JSON.stringify(result)).not.toMatch(/isCorrect|iconKey|targetValue|metric/);
    expect(repo.submit).toHaveBeenCalledWith(
      syntheticSubmission(),
      testKid,
      testParent.user.id,
      "retry-1",
      "198.51.100.1",
    );
  });

  it("rejects oversized identifiers and invalid header values", async () => {
    await expect(
      service.submit({ ...syntheticSubmission(), quizId: 2_147_483_648 }, testKid, testParent),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.submit(syntheticSubmission(), testKid, testParent, "unsafe\nheader"),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(repo.submit).not.toHaveBeenCalled();
  });

  it("checks child ownership before paginated history and returns only summary fields", async () => {
    repo.list.mockResolvedValue({
      total: 3,
      data: [
        {
          id: 9,
          quizTitle: "Synthetic quiz",
          bookTitle: "Synthetic book",
          scorePercent: 100,
          passed: true,
          createdAt: new Date("2026-12-10T00:00:00Z"),
          answers: "private",
        },
      ],
    });
    const result = await service.list(1, { page: 2, perPage: 2 }, testParent);
    expect(owned).toHaveBeenCalledWith(1, testParent);
    expect(result.meta).toEqual({ page: 2, perPage: 2, total: 3, totalPages: 2 });
    expect(result.data[0].createdAt).toBe("2026-12-10T00:00:00.000Z");
    expect(JSON.stringify(result)).not.toContain("answers");
    owned.mockRejectedValue(new NotFoundException());
    await expect(service.list(2, { page: 1, perPage: 20 }, testParent)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(repo.list).toHaveBeenCalledTimes(1);
  });

  it("rejects pagination overflow and never returns a reward on transaction failure", async () => {
    await expect(
      service.list(1, { page: 2_147_483_647, perPage: 100 }, testParent),
    ).rejects.toBeInstanceOf(BadRequestException);
    repo.submit.mockRejectedValue(new Error("Synthetic rollback"));
    await expect(service.submit(syntheticSubmission(), testKid, testParent)).rejects.toThrow(
      "Synthetic rollback",
    );
  });
});
