import { type ExecutionContext, HttpException, ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { RedisService } from "../../infrastructure/redis.service";
import { RateLimitGuard } from "./rate-limit.guard";

describe("RateLimitGuard", () => {
  const evaluate = jest.fn();
  const header = jest.fn();
  const guard = new RateLimitGuard(
    { client: { eval: evaluate } } as unknown as RedisService,
    new ConfigService({
      RATE_LIMIT_AUTH_MAX: 10,
      RATE_LIMIT_MAX: 120,
      RATE_LIMIT_WINDOW_SECONDS: 60,
    }),
  );

  function context(path = "/api/v1/auth/login", method = "POST"): ExecutionContext {
    return {
      switchToHttp: () => ({
        getRequest: () => ({
          method,
          ip: "192.0.2.10",
          url: path,
          routeOptions: { url: path },
        }),
        getResponse: () => ({ header }),
      }),
    } as unknown as ExecutionContext;
  }

  beforeEach(() => {
    jest.clearAllMocks();
    evaluate.mockResolvedValue([1, 59_001]);
  });

  it.each(["login", "refresh", "kid"])("applies the auth budget to %s", async (action) => {
    await expect(guard.canActivate(context(`/api/v1/auth/${action}`))).resolves.toBe(true);
    expect(header).toHaveBeenCalledWith("X-RateLimit-Limit", 10);
    expect(header).toHaveBeenCalledWith("X-RateLimit-Remaining", 9);
    const [, keys, key, window] = evaluate.mock.calls[0];
    expect(keys).toBe(1);
    expect(key).toMatch(/^linooks:rate:auth:[a-f0-9]{64}$/);
    expect(key).not.toContain("192.0.2.10");
    expect(window).toBe(60_000);
  });

  it("shares a general IP budget across other routes", async () => {
    await guard.canActivate(context("/api/v1/auth/me", "GET"));
    expect(header).toHaveBeenCalledWith("X-RateLimit-Limit", 120);
    expect(evaluate.mock.calls[0][2]).toMatch(/^linooks:rate:general:/);
  });

  it("permits the final request in the budget", async () => {
    evaluate.mockResolvedValue([10, 40_000]);
    await expect(guard.canActivate(context())).resolves.toBe(true);
    expect(header).toHaveBeenCalledWith("X-RateLimit-Remaining", 0);
  });

  it("returns 429 and a rounded-up retry delay once the budget is exhausted", async () => {
    evaluate.mockResolvedValue([11, 59_001]);
    try {
      await guard.canActivate(context());
      throw new Error("Rate limit was not enforced");
    } catch (error) {
      expect(error).toBeInstanceOf(HttpException);
      expect((error as HttpException).getStatus()).toBe(429);
    }
    expect(header).toHaveBeenCalledWith("Retry-After", 60);
  });

  it("fails closed without exposing Redis errors", async () => {
    evaluate.mockRejectedValue(new Error("redis://sensitive-connection-string"));
    await expect(guard.canActivate(context())).rejects.toThrow(ServiceUnavailableException);
    await expect(guard.canActivate(context())).rejects.not.toThrow("sensitive-connection-string");
  });

  it("fails closed on an invalid or non-expiring Redis window", async () => {
    evaluate.mockResolvedValue([1, -1]);
    await expect(guard.canActivate(context())).rejects.toThrow(ServiceUnavailableException);
  });

  it("does not consume the budget for preflight", async () => {
    await expect(guard.canActivate(context("/api/v1/auth/login", "OPTIONS"))).resolves.toBe(true);
    expect(evaluate).not.toHaveBeenCalled();
  });
});
