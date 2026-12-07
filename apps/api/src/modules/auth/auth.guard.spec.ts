import { type ExecutionContext, SetMetadata, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { PUBLIC_ROUTE, Public } from "./auth.decorators";
import { AuthGuard } from "./auth.guard";
import type { AuthPrincipal, AuthService } from "./auth.service";

class ProtectedController {
  protectedRoute() {}

  @Public()
  publicRoute() {}
}

@Public()
class PublicController {
  publicRoute() {}

  @SetMetadata(PUBLIC_ROUTE, false)
  protectedRoute() {}
}

const principal: AuthPrincipal = {
  user: {
    id: "00000000-0000-4000-8000-000000000101",
    role: "parent",
    name: "Synthetic parent",
    email: null,
    locale: "en",
  },
  sessionId: "00000000-0000-4000-8000-000000000102",
  expiresAt: "2030-01-01T00:15:00.000Z",
};

describe("AuthGuard", () => {
  const authenticateAccess = jest.fn();
  const guard = new AuthGuard(new Reflector(), {
    authenticateAccess,
  } as unknown as AuthService);

  function makeContext(
    authorization?: string,
    controller = ProtectedController,
    handler = ProtectedController.prototype.protectedRoute,
  ) {
    const request: { headers: { authorization?: string }; auth?: AuthPrincipal } = {
      headers: { authorization },
    };
    const context = {
      getClass: () => controller,
      getHandler: () => handler,
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;
    return { context, request };
  }

  beforeEach(() => {
    jest.clearAllMocks();
    authenticateAccess.mockResolvedValue(principal);
  });

  it.each([
    undefined,
    "",
    "Basic synthetic-credentials",
    "Bearer",
    "Bearer ",
    "Bearer token with-spaces",
    " Bearer signed-token",
    "Bearer signed-token ",
    "Bearer\tsigned-token",
    "Bearer signed-token\n",
  ])("rejects a missing or malformed bearer header: %j", async (authorization) => {
    const { context, request } = makeContext(authorization);
    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
    expect(authenticateAccess).not.toHaveBeenCalled();
    expect(request.auth).toBeUndefined();
  });

  it.each(["Bearer", "bearer", "BEARER"])(
    "verifies a %s token and attaches the verified principal",
    async (scheme) => {
      const { context, request } = makeContext(`${scheme} synthetic.signed.token`);
      await expect(guard.canActivate(context)).resolves.toBe(true);
      expect(authenticateAccess).toHaveBeenCalledTimes(1);
      expect(authenticateAccess).toHaveBeenCalledWith("synthetic.signed.token");
      expect(request.auth).toBe(principal);
    },
  );

  it("propagates an invalid-token rejection without attaching a principal", async () => {
    authenticateAccess.mockRejectedValue(new UnauthorizedException());
    const { context, request } = makeContext("Bearer invalid.signed.token");
    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
    expect(request.auth).toBeUndefined();
  });

  it("permits a public handler without credentials", async () => {
    const { context } = makeContext(
      undefined,
      ProtectedController,
      ProtectedController.prototype.publicRoute,
    );
    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(authenticateAccess).not.toHaveBeenCalled();
  });

  it("inherits public metadata from the controller", async () => {
    const { context } = makeContext(
      undefined,
      PublicController,
      PublicController.prototype.publicRoute,
    );
    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(authenticateAccess).not.toHaveBeenCalled();
  });

  it("lets explicit handler protection override a public controller", async () => {
    const { context } = makeContext(
      undefined,
      PublicController,
      PublicController.prototype.protectedRoute,
    );
    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
    expect(authenticateAccess).not.toHaveBeenCalled();
  });
});
