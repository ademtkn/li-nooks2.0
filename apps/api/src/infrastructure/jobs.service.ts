import {
  Inject,
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from "@nestjs/common";
import { asc, eq, isNull, sql } from "drizzle-orm";
import { DatabaseService } from "../database/database.service";
import { jobOutbox } from "../database/schema";
import { QueueService } from "./queue.service";

/** Durable PostgreSQL intent → BullMQ delivery; reward granting remains a separate worker. */
@Injectable()
export class JobsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(JobsService.name);
  private timer?: ReturnType<typeof setInterval>;
  private running?: Promise<number>;

  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(QueueService) private readonly queues: QueueService,
  ) {}

  onModuleInit(): void {
    this.timer = setInterval(() => {
      void this.dispatchOnce().catch(() => this.logger.warn("Background job delivery unavailable"));
    }, 1_000);
    this.timer.unref();
  }

  async dispatchOnce(): Promise<number> {
    if (this.running) return this.running;
    this.running = this.deliver();
    try {
      return await this.running;
    } finally {
      this.running = undefined;
    }
  }

  private async deliver(): Promise<number> {
    return this.database.db.transaction(async (tx) => {
      const rows = await tx
        .select()
        .from(jobOutbox)
        .where(isNull(jobOutbox.deliveredAt))
        .orderBy(asc(jobOutbox.createdAt))
        .limit(25)
        .for("update", { skipLocked: true });
      let delivered = 0;
      for (const row of rows) {
        try {
          const queue = row.topic === "book.tts" ? this.queues.ttsQueue : this.queues.queue;
          await queue.add(row.topic, row.payload, {
            jobId: `outbox-${row.id}`,
            attempts: 3,
            backoff: { type: "exponential", delay: 1_000 },
            removeOnComplete: false,
            removeOnFail: false,
          });
          await tx
            .update(jobOutbox)
            .set({
              deliveredAt: new Date(),
              attempts: sql`${jobOutbox.attempts}+1`,
              lastError: null,
              updatedAt: new Date(),
            })
            .where(eq(jobOutbox.id, row.id));
          delivered += 1;
        } catch {
          await tx
            .update(jobOutbox)
            .set({
              attempts: sql`${jobOutbox.attempts}+1`,
              lastError: "Queue delivery unavailable",
              updatedAt: new Date(),
            })
            .where(eq(jobOutbox.id, row.id));
        }
      }
      return delivered;
    });
  }

  async onModuleDestroy(): Promise<void> {
    if (this.timer) clearInterval(this.timer);
    await this.running?.catch(() => undefined);
  }
}
