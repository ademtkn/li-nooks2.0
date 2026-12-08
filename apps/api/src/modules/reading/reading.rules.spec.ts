import { BadRequestException, ConflictException } from "@nestjs/common";
import { completionProgress, nextProgress } from "./reading.rules";

describe("reading progress and completion rules", () => {
  const log = { completed: false, pagesRead: 3, secondsSpent: 90 };

  it("treats seconds as a cumulative counter and never rolls either counter back", () => {
    expect(nextProgress(log, { lastPage: 2, secondsSpent: 30 }, 4)).toEqual({
      pagesRead: 3,
      secondsSpent: 90,
    });
    expect(nextProgress(log, { lastPage: 4, secondsSpent: 120 }, 4)).toEqual({
      pagesRead: 4,
      secondsSpent: 120,
    });
    expect(nextProgress(log, { lastPage: 3 }, 4).secondsSpent).toBe(90);
  });

  it("rejects pages outside the book rather than silently accepting invented progress", () => {
    expect(() => nextProgress(log, { lastPage: 5 }, 4)).toThrow(BadRequestException);
    expect(() =>
      completionProgress({ ...log, pagesRead: 4 }, { pagesRead: 5, secondsSpent: 90 }, 4),
    ).toThrow(BadRequestException);
  });

  it("does not let a completion request manufacture previously unrecorded full-book progress", () => {
    expect(() => completionProgress(log, { pagesRead: 4, secondsSpent: 120 }, 4)).toThrow(
      ConflictException,
    );
    expect(() =>
      completionProgress({ ...log, pagesRead: 4 }, { pagesRead: 3, secondsSpent: 120 }, 4),
    ).toThrow(ConflictException);
  });

  it("finishes a fully progressed book with monotonic duration", () => {
    expect(
      completionProgress({ ...log, pagesRead: 4 }, { pagesRead: 4, secondsSpent: 60 }, 4),
    ).toEqual({ pagesRead: 4, secondsSpent: 90 });
  });

  it("makes a repeated completion a no-op while rejecting further progress writes", () => {
    const finished = { ...log, completed: true, pagesRead: 4 };
    expect(completionProgress(finished, { pagesRead: 4, secondsSpent: 120 }, 4)).toBeNull();
    expect(() => nextProgress(finished, { lastPage: 4, secondsSpent: 120 }, 4)).toThrow(
      ConflictException,
    );
  });
});
