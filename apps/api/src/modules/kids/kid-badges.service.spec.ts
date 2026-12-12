import { BadRequestException, ForbiddenException } from "@nestjs/common";
import type { DatabaseService } from "../../database/database.service";
import type { KidRecord } from "../../database/schema";
import type { MediaService } from "../media/media.service";
import { KidBadgesService } from "./kid-badges.service";

describe("owned child badge scope", () => {
  const transaction = jest.fn();
  const service = new KidBadgesService(
    { db: { transaction } } as unknown as DatabaseService,
    {} as MediaService,
  );
  const kid = { id: 7 } as KidRecord;
  it("cannot reuse a selected child's proof to read a different child's URL", async () => {
    await expect(service.list(8, { page: 1, perPage: 20 }, kid)).rejects.toThrow(
      ForbiddenException,
    );
    expect(transaction).not.toHaveBeenCalled();
  });
  it("rejects pagination outside the supported DB range before querying", async () => {
    await expect(
      service.list(7, { page: Number.MAX_SAFE_INTEGER, perPage: 100 }, kid),
    ).rejects.toThrow(BadRequestException);
    expect(transaction).not.toHaveBeenCalled();
  });
});
