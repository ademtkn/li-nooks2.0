import {
  Inject,
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Queue } from "bullmq";
import type Redis from "ioredis";
import { RedisService } from "./redis.service";

/** Queue foundation; domain jobs and workers are added with their owning modules. */
@Injectable()
export class QueueService implements OnModuleInit, OnModuleDestroy {
  readonly queue: Queue;
  readonly ttsQueue: Queue;
  private readonly connection: Redis;
  private readonly logger = new Logger(QueueService.name);

  constructor(
    @Inject(RedisService) redis: RedisService,
    @Inject(ConfigService) config: ConfigService,
  ) {
    this.connection = redis.client.duplicate({
      lazyConnect: true,
      maxRetriesPerRequest: null,
      enableOfflineQueue: true,
    });
    this.connection.on("error", () => this.logger.warn("Queue connection unavailable"));
    const prefix = config.get<string>("JOB_QUEUE_PREFIX") ?? "linooks";
    this.queue = new Queue("maintenance", { connection: this.connection, prefix });
    this.ttsQueue = new Queue("book-tts", { connection: this.connection, prefix });
    this.queue.on("error", () => this.logger.warn("Maintenance queue unavailable"));
    this.ttsQueue.on("error", () => this.logger.warn("TTS queue unavailable"));
  }

  async onModuleInit(): Promise<void> {
    await this.queue.waitUntilReady();
    await this.ttsQueue.waitUntilReady();
  }

  async onModuleDestroy(): Promise<void> {
    await this.queue.close();
    await this.ttsQueue.close();
    if (this.connection.status === "ready") await this.connection.quit();
    else this.connection.disconnect();
  }
}
