import {
  Inject,
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { type Job, UnrecoverableError, Worker } from "bullmq";
import type Redis from "ioredis";
import { RedisService } from "../../infrastructure/redis.service";
import { TTS_QUEUE_NAME, TTS_TOPIC, TtsInputChangedError, TtsQueuePayload } from "./tts.model";
import { TtsService } from "./tts.service";

@Injectable()
export class TtsWorker implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TtsWorker.name);
  private worker?: Worker;
  private connection?: Redis;
  constructor(
    @Inject(RedisService) private readonly redis: RedisService,
    @Inject(TtsService) private readonly service: TtsService,
    @Inject(ConfigService) private readonly config: ConfigService,
  ) {}
  async onModuleInit() {
    this.connection = this.redis.client.duplicate({
      lazyConnect: true,
      maxRetriesPerRequest: null,
      enableOfflineQueue: true,
      commandTimeout: undefined,
    });
    this.connection.on("error", () => this.logger.warn("TTS worker connection unavailable"));
    this.worker = new Worker(TTS_QUEUE_NAME, (job) => this.process(job), {
      connection: this.connection,
      concurrency: 1,
      prefix: this.config.get<string>("JOB_QUEUE_PREFIX") ?? "linooks",
    });
    this.worker.on("error", () => this.logger.warn("TTS worker unavailable"));
    await this.worker.waitUntilReady();
  }
  async process(job: Pick<Job, "name" | "data" | "attemptsMade" | "opts">) {
    const payload = TtsQueuePayload.safeParse(job.data);
    if (job.name !== TTS_TOPIC || !payload.success)
      throw new UnrecoverableError("Unsupported TTS job");
    try {
      return await this.service.process(
        payload.data.jobId,
        payload.data.bookId,
        job.attemptsMade + 1 >= (job.opts.attempts ?? 1),
      );
    } catch (error) {
      if (error instanceof TtsInputChangedError) throw new UnrecoverableError(error.message);
      throw error;
    }
  }
  async onModuleDestroy() {
    await this.worker?.close();
    if (this.connection?.status === "ready") await this.connection.quit();
    else this.connection?.disconnect();
  }
}
