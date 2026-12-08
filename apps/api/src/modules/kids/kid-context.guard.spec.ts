import { type ExecutionContext, ForbiddenException } from "@nestjs/common";
import { KidContextGuard } from "./kid-context.guard";
import type { KidPinService } from "./kid-pin.service";
import type { KidsService } from "./kids.service";
import { testKid, testParent } from "./kids.test-fixtures";

jest.mock("../media/media.service", () => ({ MediaService: class MediaService {} }));

describe("KidContextGuard", () => {
  let owned: jest.Mock;
  let verified: jest.Mock;
  let guard: KidContextGuard;
  beforeEach(() => {
    owned = jest.fn().mockResolvedValue(testKid);
    verified = jest.fn().mockResolvedValue(undefined);
    guard = new KidContextGuard(
      { assertOwned: owned } as unknown as KidsService,
      { assertVerified: verified } as unknown as KidPinService,
    );
  });
  const context = (request: unknown) =>
    ({ switchToHttp: () => ({ getRequest: () => request }) }) as unknown as ExecutionContext;

  it("requires both owning-parent authorization and a PIN proof before setting request.kid", async () => {
    const request = { auth: testParent, headers: { "x-kid-id": "1" }, kid: undefined };
    await expect(guard.canActivate(context(request))).resolves.toBe(true);
    expect(owned).toHaveBeenCalledWith(1, testParent);
    expect(verified).toHaveBeenCalledWith(testKid, testParent);
    expect(request.kid).toBe(testKid);
  });

  it.each([
    undefined,
    "",
    "0",
    "-1",
    "1.5",
    "01",
    "1,2",
    "1e2",
    "2147483648",
    "9007199254740992",
    ["1", "2"],
  ])("rejects an ambiguous or invalid X-Kid-Id %s", async (header) => {
    await expect(
      guard.canActivate(context({ auth: testParent, headers: { "x-kid-id": header } })),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(owned).not.toHaveBeenCalled();
  });

  it("does not allow teacher tokens to impersonate child context", async () => {
    await expect(
      guard.canActivate(
        context({
          headers: { "x-kid-id": "1" },
          auth: { ...testParent, user: { ...testParent.user, role: "teacher" } },
        }),
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(owned).not.toHaveBeenCalled();
  });

  it("does not populate child context when PIN verification is absent", async () => {
    verified.mockRejectedValue(new ForbiddenException());
    const request = { auth: testParent, headers: { "x-kid-id": "1" }, kid: undefined };
    await expect(guard.canActivate(context(request))).rejects.toBeInstanceOf(ForbiddenException);
    expect(request.kid).toBeUndefined();
  });
});
