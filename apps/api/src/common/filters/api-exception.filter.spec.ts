import { ApiError, LoginRequest } from "@linooks/contracts";
import { type ArgumentsHost, HttpException } from "@nestjs/common";
import { ZodValidationPipe } from "../validation/zod-validation.pipe";
import { ApiExceptionFilter } from "./api-exception.filter";

describe("ApiExceptionFilter", () => {
  function run(exception: unknown) {
    const reply = {
      header: jest.fn().mockReturnThis(),
      status: jest.fn().mockReturnThis(),
      send: jest.fn().mockReturnThis(),
    };
    const host = {
      switchToHttp: () => ({
        getRequest: () => ({ id: "synthetic-request-id" }),
        getResponse: () => reply,
      }),
    } as unknown as ArgumentsHost;
    new ApiExceptionFilter().catch(exception, host);
    const payload = reply.send.mock.calls[0][0];
    expect(ApiError.safeParse(payload).success).toBe(true);
    expect(reply.header).toHaveBeenCalledWith("x-request-id", "synthetic-request-id");
    expect(payload.error.requestId).toBe("synthetic-request-id");
    return { reply, payload };
  }

  it.each([
    [400, "VALIDATION_ERROR"],
    [401, "UNAUTHENTICATED"],
    [402, "PAYMENT_REQUIRED"],
    [403, "FORBIDDEN"],
    [404, "NOT_FOUND"],
    [409, "CONFLICT"],
    [413, "VALIDATION_ERROR"],
    [415, "VALIDATION_ERROR"],
    [429, "RATE_LIMITED"],
    [500, "INTERNAL"],
    [503, "INTERNAL"],
  ])("maps HTTP %s to the frozen %s error code", (status, code) => {
    const { reply, payload } = run(new HttpException("sensitive backend message", status));
    expect(reply.status).toHaveBeenCalledWith(status);
    expect(payload.error.code).toBe(code);
    expect(JSON.stringify(payload)).not.toContain("sensitive backend message");
  });

  it.each([400, 413, 415, 429])("normalizes Fastify errors with statusCode %s", (statusCode) => {
    const { reply, payload } = run({ statusCode, message: "parser input with secret" });
    expect(reply.status).toHaveBeenCalledWith(statusCode);
    expect(JSON.stringify(payload)).not.toContain("parser input");
  });

  it("does not leak SQL, stacks, credentials or arbitrary internal exception details", () => {
    const error = new Error("SELECT password_hash FROM users WHERE password = synthetic-secret");
    const { reply, payload } = run(error);
    expect(reply.status).toHaveBeenCalledWith(500);
    expect(payload.error).toEqual({
      code: "INTERNAL",
      message: "Internal server error",
      requestId: "synthetic-request-id",
    });
    expect(JSON.stringify(payload)).not.toContain("synthetic-secret");
  });

  it("includes only redacted Zod request-validation details", () => {
    let exception: unknown;
    try {
      new ZodValidationPipe(LoginRequest).transform({ username: "s", password: "secret" });
    } catch (error) {
      exception = error;
    }
    const { reply, payload } = run(exception);
    expect(reply.status).toHaveBeenCalledWith(400);
    expect(payload.error.code).toBe("VALIDATION_ERROR");
    expect(payload.error.details).toEqual([
      { field: "username", message: "Value is too short or too small" },
      { field: "password", message: "Value is too short or too small" },
    ]);
    expect(JSON.stringify(payload)).not.toContain("secret");
  });

  it("does not misclassify an uncaught server-side Zod failure as invalid client input", () => {
    const parsed = LoginRequest.safeParse({});
    if (parsed.success) throw new Error("Synthetic input must fail the contract");
    const { reply, payload } = run(parsed.error);
    expect(reply.status).toHaveBeenCalledWith(500);
    expect(payload.error.code).toBe("INTERNAL");
    expect(payload.error.details).toBeUndefined();
  });

  it.each([200, 700, "400", Number.NaN, undefined])(
    "treats invalid error status %s as an internal failure",
    (statusCode) => {
      const { reply, payload } = run({ statusCode });
      expect(reply.status).toHaveBeenCalledWith(500);
      expect(payload.error.code).toBe("INTERNAL");
    },
  );
});
