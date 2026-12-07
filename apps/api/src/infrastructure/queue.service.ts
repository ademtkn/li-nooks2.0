import {
  Inject,
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from "@nestjs/common";
import { Queue } from "bullmq";
import type Redis from "ioredis";
import { RedisService } from "./redis.service";

/** Queue foundation; domain jobs and workers are added with their owning modules. */
@Injectable()
export class QueueService implements OnModuleInit, OnModuleDestroy {
  readonly queue: Queue;
  private readonly connection: Redis;
  private readonly logger = new Logger(QueueService.name);

  constructor(@Inject(RedisService) redis: RedisService) {
    this.connection = redis.client.duplicate({
      lazyConnect: true,
      maxRetriesPerRequest: null,
      enableOfflineQueue: true,
    });
    this.connection.on("error", () => this.logger.warn("Queue connection unavailable"));
    this.queue = new Queue("maintenance", { connection: this.connection });
    this.queue.on("error", () => this.logger.warn("Maintenance queue unavailable"));
  }

  async onModuleInit(): Promise<void> {
    await this.queue.waitUntilReady();
  }

  async onModuleDestroy(): Promise<void> {
    await this.queue.close();
    if (this.connection.status === "ready") await this.connection.quit();
    else this.connection.disconnect();
  }
}
