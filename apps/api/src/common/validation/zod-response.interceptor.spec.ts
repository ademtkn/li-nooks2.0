import { LoginResponse } from "@linooks/contracts";
import { type ExecutionContext, InternalServerErrorException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { firstValueFrom, of } from "rxjs";
import { RESPONSE_CONTRACT, ZodResponse, ZodResponseInterceptor } from "./zod-response.interceptor";

describe("ZodResponseInterceptor", () => {
  const response = {
    accessToken: "synthetic-access-token",
    refreshToken: "synthetic-refresh-token",
    user: {
      id: "00000000-0000-4000-8000-000000000001",
      role: "parent",
      name: "Synthetic Parent",
      email: null,
      locale: "ky",
    },
  };

  function contextFor(handler: () => unknown, controller: new () => unknown): ExecutionContext {
    return {
      getHandler: () => handler,
      getClass: () => controller,
    } as unknown as ExecutionContext;
  }

  class Controller {
    @ZodResponse(LoginResponse)
    login() {}

    logout() {}
  }

  const interceptor = new ZodResponseInterceptor(new Reflector());

  it("serializes through the shared response schema, removing sensitive extra fields", async () => {
    const result = await firstValueFrom(
      interceptor.intercept(contextFor(Controller.prototype.login, Controller), {
        handle: () =>
          of({ ...response, user: { ...response.user, passwordHash: "synthetic-secret-hash" } }),
      }),
    );
    expect(result).toEqual(response);
    expect(JSON.stringify(result)).not.toContain("passwordHash");
  });

  it("reports malformed server responses as internal errors", async () => {
    await expect(
      firstValueFrom(
        interceptor.intercept(contextFor(Controller.prototype.login, Controller), {
          handle: () => of({ ...response, user: { ...response.user, id: "invalid" } }),
        }),
      ),
    ).rejects.toBeInstanceOf(InternalServerErrorException);
  });

  it("leaves a 204 endpoint without a response contract empty", async () => {
    const result = await firstValueFrom(
      interceptor.intercept(contextFor(Controller.prototype.logout, Controller), {
        handle: () => of(undefined),
      }),
    );
    expect(result).toBeUndefined();
  });

  it("stores the actual shared schema as metadata", () => {
    expect(new Reflector().get(RESPONSE_CONTRACT, Controller.prototype.login)).toBe(LoginResponse);
  });
});
