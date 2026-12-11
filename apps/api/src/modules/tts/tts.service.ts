import { ExportJob } from "@linooks/contracts";
import {
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  type OnModuleDestroy,
  type OnModuleInit,
} from "@nestjs/common";
import { and, asc, eq, inArray, isNull, ne, sql } from "drizzle-orm";
import { DatabaseService } from "../../database/database.service";
import { bookPages, books, jobOutbox, languages, ttsJobs } from "../../database/schema";
import { QueueService } from "../../infrastructure/queue.service";
import { AuditService } from "../audit/audit.service";
import { MediaService } from "../media/media.service";
import { PollyStubProvider } from "./polly-stub.provider";
import { TTS_TOPIC, TtsInputChangedError, ttsInputHash, ttsRecoveryDecision } from "./tts.model";

type TtsRecord = typeof ttsJobs.$inferSelect;
@Injectable()
export class TtsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TtsService.name);
  private timer?: ReturnType<typeof setInterval>;
  private recovering?: Promise<void>;
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(MediaService) private readonly media: MediaService,
    @Inject(AuditService) private readonly audit: AuditService,
    @Inject(PollyStubProvider) private readonly provider: PollyStubProvider,
    @Inject(QueueService) private readonly queues: QueueService,
  ) {}
  async onModuleInit() {
    await this.recover().catch(() => this.logger.warn("TTS recovery deferred"));
    this.timer = setInterval(
      () => void this.recover().catch(() => this.logger.warn("TTS recovery deferred")),
      10_000,
    );
    this.timer.unref();
  }
  async onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
    await this.recovering?.catch(() => undefined);
  }
  private result(row: TtsRecord): ExportJob {
    return ExportJob.parse({
      jobId: row.id,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
      downloadUrl: null,
    });
  }
  async status(bookId: number, jobId: string): Promise<ExportJob> {
    const [row] = await this.database.db
      .select()
      .from(ttsJobs)
      .where(and(eq(ttsJobs.id, jobId), eq(ttsJobs.bookId, bookId)))
      .limit(1);
    if (!row) throw new NotFoundException("TTS job not found");
    try {
      return this.result(await this.reconcile(row));
    } catch {
      // A Redis outage must not discard the durable DB job or pretend it has completed.
      this.logger.warn("TTS status reconciliation deferred");
      return this.result(row);
    }
  }
  async recover(): Promise<void> {
    if (this.recovering) return this.recovering;
    this.recovering = this.sweep();
    try {
      await this.recovering;
    } finally {
      this.recovering = undefined;
    }
  }
  private async sweep() {
    const rows = await this.database.db
      .select()
      .from(ttsJobs)
      .where(inArray(ttsJobs.status, ["queued", "processing"]))
      .orderBy(asc(ttsJobs.updatedAt))
      .limit(100);
    for (const row of rows) await this.reconcile(row);
  }
  private async reconcile(row: TtsRecord): Promise<TtsRecord> {
    if (row.status === "ready" || row.status === "failed") return row;
    return this.database.db.transaction(async (tx) => {
      // The audio writer holds this lock while committing its pages. Polls must not block it
      // or report failure for a result that is about to commit.
      const [current] = await tx
        .select()
        .from(ttsJobs)
        .where(eq(ttsJobs.id, row.id))
        .for("update", { skipLocked: true });
      if (!current || current.status === "ready" || current.status === "failed")
        return current ?? row;
      const [intent] = await tx
        .select()
        .from(jobOutbox)
        .where(
          and(eq(jobOutbox.topic, TTS_TOPIC), sql`${jobOutbox.payload}->>'jobId' = ${current.id}`),
        )
        .orderBy(asc(jobOutbox.createdAt))
        .limit(1)
        .for("update");
      // Initial delivery remains the outbox dispatcher's responsibility.
      if (!intent?.deliveredAt) return current;
      const queued = await this.queues.ttsQueue.getJob(`outbox-${intent.id}`);
      const state = queued ? await queued.getState() : "missing";
      const decision = ttsRecoveryDecision(state, {
        attempts: intent.attempts,
        createdAt: current.createdAt,
      });
      if (decision === "pending") return current;
      if (decision === "failed") {
        const [failed] = await tx
          .update(ttsJobs)
          .set({
            status: "failed",
            error: "TTS queue ended without a committed result",
            updatedAt: new Date(),
          })
          .where(and(eq(ttsJobs.id, current.id), inArray(ttsJobs.status, ["queued", "processing"])))
          .returning();
        if (failed)
          await this.audit.record(
            {
              actorId: current.actorId,
              action: "book.tts_failed",
              entity: "books",
              entityId: String(current.bookId),
            },
            tx,
          );
        return failed ?? current;
      }
      // A Redis restart can remove a delivered job. Reuse the same outbox ID and bounded
      // delivery budget; never duplicate the business intent or touch another queue.
      await tx
        .update(jobOutbox)
        .set({ deliveredAt: null, lastError: "TTS queue recovery pending", updatedAt: new Date() })
        .where(eq(jobOutbox.id, intent.id));
      const [pending] = await tx
        .update(ttsJobs)
        .set({ status: "queued", error: null, updatedAt: new Date() })
        .where(eq(ttsJobs.id, current.id))
        .returning();
      await this.audit.record(
        {
          actorId: current.actorId,
          action: "book.tts_requeued",
          entity: "books",
          entityId: String(current.bookId),
        },
        tx,
      );
      return pending;
    });
  }
  async process(jobId: string, bookId: number, finalAttempt = true): Promise<ExportJob> {
    const newKeys: string[] = [];
    try {
      const claimed = await this.database.db.transaction(async (tx) => {
        const [row] = await tx
          .select()
          .from(ttsJobs)
          .where(and(eq(ttsJobs.id, jobId), eq(ttsJobs.bookId, bookId)))
          .for("update");
        if (!row) throw new NotFoundException("TTS job not found");
        if (row.status === "ready" || row.status === "failed") return row;
        const [updated] = await tx
          .update(ttsJobs)
          .set({ status: "processing", error: null, updatedAt: new Date() })
          .where(eq(ttsJobs.id, jobId))
          .returning();
        return updated;
      });
      if (claimed.status === "ready" || claimed.status === "failed") return this.result(claimed);
      const completed = await this.database.db.transaction(async (tx) => {
        const [job] = await tx.select().from(ttsJobs).where(eq(ttsJobs.id, jobId)).for("update");
        if (!job || job.bookId !== bookId) throw new NotFoundException("TTS job not found");
        if (job.status === "ready" || job.status === "failed") return job;
        this.provider.assertEnabled();
        const [book] = await tx.select().from(books).where(eq(books.id, bookId)).for("update");
        if (!book || book.status !== "draft") throw new TtsInputChangedError();
        const [language] = await tx
          .select()
          .from(languages)
          .where(eq(languages.id, book.languageId))
          .limit(1);
        const pages = await tx
          .select()
          .from(bookPages)
          .where(eq(bookPages.bookId, bookId))
          .orderBy(asc(bookPages.position))
          .for("update");
        if (
          !language ||
          language.code !== job.language ||
          !pages.length ||
          pages.some((page) => !page.text?.trim()) ||
          ttsInputHash(job.language, pages) !== job.inputHash
        )
          throw new TtsInputChangedError();
        for (const page of pages) {
          // Uploaded or previously generated audio is preserved. This stub only fills gaps.
          if (page.audioKey) continue;
          const tone = await this.provider.synthesize(page.text as string, job.language);
          const key = await this.media.put(tone.audio, "audio/mpeg", `tts-stub-b${bookId}`);
          newKeys.push(key);
          const updated = await tx
            .update(bookPages)
            .set({
              audioKey: key,
              audioDurationMs: tone.durationMs,
              highlightMarks: null,
              updatedAt: new Date(),
            })
            .where(and(eq(bookPages.id, page.id), isNull(bookPages.audioKey)))
            .returning({ id: bookPages.id });
          if (updated.length !== 1) throw new TtsInputChangedError();
        }
        await tx.update(books).set({ updatedAt: new Date() }).where(eq(books.id, bookId));
        await this.audit.record(
          {
            actorId: job.actorId,
            action: "book.tts_stub_ready",
            entity: "books",
            entityId: String(bookId),
          },
          tx,
        );
        const [ready] = await tx
          .update(ttsJobs)
          .set({ status: "ready", resultKeys: newKeys, error: null, updatedAt: new Date() })
          .where(eq(ttsJobs.id, jobId))
          .returning();
        return ready;
      });
      return this.result(completed);
    } catch (error) {
      // Check an ambiguous commit before removing files: referenced private audio must survive.
      let current: TtsRecord | undefined;
      try {
        [current] = await this.database.db
          .select()
          .from(ttsJobs)
          .where(eq(ttsJobs.id, jobId))
          .limit(1);
      } catch {
        throw error;
      }
      if (current?.status === "ready") return this.result(current);
      await Promise.allSettled(newKeys.map((key) => this.media.delete(key)));
      const terminal = finalAttempt || error instanceof TtsInputChangedError;
      await this.database.db
        .update(ttsJobs)
        .set({
          status: terminal ? "failed" : "queued",
          error: "TTS stub processing unavailable",
          updatedAt: new Date(),
        })
        .where(and(eq(ttsJobs.id, jobId), ne(ttsJobs.status, "ready")))
        .catch(() => undefined);
      throw error;
    }
  }
}
