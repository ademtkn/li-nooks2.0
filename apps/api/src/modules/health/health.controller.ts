import { Controller, Get, Inject, ServiceUnavailableException } from "@nestjs/common";
import { sql } from "drizzle-orm";
import { DatabaseService } from "../../database/database.service";
import { RedisService } from "../../infrastructure/redis.service";
import { Public } from "../auth/auth.decorators";

@Controller("health")
export class HealthController {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(RedisService) private readonly redis: RedisService,
  ) {}
  @Public()
  @Get()
  async health(): Promise<{ status: "ok" }> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        Promise.all([
          this.database.db.execute(sql`select 1`),
          this.redis.client.ping().then((reply) => {
            if (reply !== "PONG") throw new Error("Redis unavailable");
          }),
        ]),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error("Health timeout")), 2500);
          timer.unref();
        }),
      ]);
      return { status: "ok" };
    } catch {
      throw new ServiceUnavailableException();
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
}
