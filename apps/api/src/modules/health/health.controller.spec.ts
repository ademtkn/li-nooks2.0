import { ServiceUnavailableException } from "@nestjs/common";
import type { DatabaseService } from "../../database/database.service";
import type { RedisService } from "../../infrastructure/redis.service";
import { HealthController } from "./health.controller";

function fixture() {
  const execute = jest.fn().mockResolvedValue([{ value: 1 }]);
  const ping = jest.fn().mockResolvedValue("PONG");
  const controller = new HealthController(
    { db: { execute } } as unknown as DatabaseService,
    { client: { ping } } as unknown as RedisService,
  );
  return { execute, ping, controller };
}
describe("dependency health readiness", () => {
  it("returns the unchanged public shape only after PostgreSQL and Redis respond", async () => {
    const { execute, ping, controller } = fixture();
    await expect(controller.health()).resolves.toEqual({ status: "ok" });
    expect(execute).toHaveBeenCalledTimes(1);
    expect(ping).toHaveBeenCalledTimes(1);
  });
  it.each(["postgres", "redis"])(
    "returns a safe 503 when %s is unavailable",
    async (dependency) => {
      const { execute, ping, controller } = fixture();
      (dependency === "postgres" ? execute : ping).mockRejectedValue(
        new Error("Synthetic private connection details"),
      );
      try {
        await controller.health();
        throw new Error("Expected readiness failure");
      } catch (error) {
        expect(error).toBeInstanceOf(ServiceUnavailableException);
        expect((error as ServiceUnavailableException).getStatus()).toBe(503);
        expect(String(error)).not.toContain("Synthetic private");
      }
    },
  );
  it("rejects a Redis response which did not confirm PONG", async () => {
    const { ping, controller } = fixture();
    ping.mockResolvedValue("ERROR");
    await expect(controller.health()).rejects.toThrow(ServiceUnavailableException);
  });
  it("bounds a stalled dependency probe", async () => {
    jest.useFakeTimers();
    try {
      const { execute, controller } = fixture();
      execute.mockImplementation(() => new Promise(() => {}));
      const result = expect(controller.health()).rejects.toThrow(ServiceUnavailableException);
      await jest.advanceTimersByTimeAsync(2500);
      await result;
    } finally {
      jest.useRealTimers();
    }
  });
});
