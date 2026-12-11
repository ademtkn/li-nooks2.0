import { createHash } from "node:crypto";
import {
  type CanActivate,
  type ExecutionContext,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { FastifyReply, FastifyRequest } from "fastify";
import { RedisService } from "../../infrastructure/redis.service";

const INCREMENT_WINDOW = `
local count = redis.call('INCR', KEYS[1])
if count == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end
return { count, redis.call('PTTL', KEYS[1]) }
`;

@Injectable()
export class RateLimitGuard implements CanActivate {
  constructor(
    @Inject(RedisService) private readonly redis: RedisService,
    @Inject(ConfigService) private readonly config: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const http = context.switchToHttp();
    const request = http.getRequest<FastifyRequest>();
    if (request.method === "OPTIONS") return true;

    const reply = http.getResponse<FastifyReply>();
    const path = request.routeOptions?.url ?? request.url.split("?", 1)[0];
    const auth = /\/auth\/(?:login|refresh|kid|oauth\/[^/]+(?:\/url)?)\/?$/.test(path);
    const limit = this.config.getOrThrow<number>(auth ? "RATE_LIMIT_AUTH_MAX" : "RATE_LIMIT_MAX");
    const windowSeconds = this.config.getOrThrow<number>("RATE_LIMIT_WINDOW_SECONDS");
    const ipHash = createHash("sha256").update(request.ip).digest("hex");
    const key = `linooks:rate:${auth ? "auth" : "general"}:${ipHash}`;

    let result: unknown;
    try {
      result = await this.redis.client.eval(INCREMENT_WINDOW, 1, key, windowSeconds * 1_000);
    } catch {
      throw new ServiceUnavailableException("Request protection is temporarily unavailable");
    }
    if (
      !Array.isArray(result) ||
      result.length !== 2 ||
      typeof result[0] !== "number" ||
      typeof result[1] !== "number" ||
      result[0] < 1 ||
      result[1] < 0
    ) {
      throw new ServiceUnavailableException("Request protection is temporarily unavailable");
    }

    const [count, ttl] = result;
    reply.header("X-RateLimit-Limit", limit);
    reply.header("X-RateLimit-Remaining", Math.max(0, limit - count));
    if (count > limit) {
      reply.header("Retry-After", Math.max(1, Math.ceil(ttl / 1_000)));
      throw new HttpException("Too many requests", HttpStatus.TOO_MANY_REQUESTS);
    }
    return true;
  }
}
