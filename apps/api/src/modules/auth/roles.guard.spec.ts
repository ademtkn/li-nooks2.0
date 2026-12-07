import { Role } from "@linooks/contracts";
import { type ExecutionContext, ForbiddenException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Roles } from "./auth.decorators";
import type { AuthPrincipal } from "./auth.service";
import { RolesGuard } from "./roles.guard";

class UnrestrictedController {
  route() {}
}

@Roles("teacher")
class TeacherController {
  route() {}

  @Roles("admin")
  adminRoute() {}
}

function principal(role: Role): AuthPrincipal {
  return {
    user: {
      id: "00000000-0000-4000-8000-000000000201",
      role,
      name: "Synthetic role fixture",
      email: null,
      locale: "ky",
    },
    sessionId: "00000000-0000-4000-8000-000000000202",
    expiresAt: "2030-01-01T00:15:00.000Z",
  };
}

describe("RolesGuard", () => {
  const guard = new RolesGuard(new Reflector());

  function context(
    role?: Role,
    controller = UnrestrictedController,
    handler = UnrestrictedController.prototype.route,
  ): ExecutionContext {
    return {
      getClass: () => controller,
      getHandler: () => handler,
      switchToHttp: () => ({ getRequest: () => ({ auth: role ? principal(role) : undefined }) }),
    } as unknown as ExecutionContext;
  }

  it.each(Role.options.flatMap((required) => Role.options.map((actual) => ({ required, actual }))))(
    "allows $actual only when explicitly granted by $required",
    ({ required, actual }) => {
      @Roles(required)
      class RestrictedController {
        route() {}
      }
      const requestContext = context(
        actual,
        RestrictedController,
        RestrictedController.prototype.route,
      );
      if (actual === required) {
        expect(guard.canActivate(requestContext)).toBe(true);
      } else {
        expect(() => guard.canActivate(requestContext)).toThrow(ForbiddenException);
      }
    },
  );

  it.each(["teacher", "deputy"] as const)("allows any explicitly listed role: %s", (role) => {
    @Roles("teacher", "deputy")
    class StaffController {
      route() {}
    }
    expect(guard.canActivate(context(role, StaffController, StaffController.prototype.route))).toBe(
      true,
    );
  });

  it("rejects a protected route when the authentication principal is missing", () => {
    expect(() =>
      guard.canActivate(context(undefined, TeacherController, TeacherController.prototype.route)),
    ).toThrow(ForbiddenException);
  });

  it("permits routes without role metadata and leaves authentication to AuthGuard", () => {
    expect(guard.canActivate(context())).toBe(true);
  });

  it("treats an explicitly empty roles list as unrestricted", () => {
    @Roles()
    class EmptyRolesController {
      route() {}
    }
    expect(
      guard.canActivate(
        context(undefined, EmptyRolesController, EmptyRolesController.prototype.route),
      ),
    ).toBe(true);
  });

  it("uses handler roles ahead of controller roles", () => {
    expect(
      guard.canActivate(
        context("admin", TeacherController, TeacherController.prototype.adminRoute),
      ),
    ).toBe(true);
    expect(() =>
      guard.canActivate(
        context("teacher", TeacherController, TeacherController.prototype.adminRoute),
      ),
    ).toThrow(ForbiddenException);
  });
});
