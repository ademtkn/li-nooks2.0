import { AuthUser, ExportJob, ReportRequest, Uuid } from "@linooks/contracts";
import {
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  type OnModuleDestroy,
  type OnModuleInit,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { type Job, Queue, Worker } from "bullmq";
import { and, asc, eq, inArray } from "drizzle-orm";
import type Redis from "ioredis";
import { DatabaseService } from "../../database/database.service";
import { reportExports, users } from "../../database/schema";
import { RedisService } from "../../infrastructure/redis.service";
import { AuditService } from "../audit/audit.service";
import type { AuthPrincipal } from "../auth/auth.service";
import { MediaService } from "../media/media.service";
import { ReportsRepo } from "./reports.repo";
import { reportCsv, reportPeriod } from "./reports.rules";

export const REPORT_EXPORT_QUEUE = "linooks-report-exports";
type ExportRecord = typeof reportExports.$inferSelect;

@Injectable()
export class ReportsExportsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ReportsExportsService.name);
  private readonly connection: Redis;
  private readonly queue: Queue;
  private worker?: Worker;
  private timer?: ReturnType<typeof setInterval>;
  private sweeping = false;
  private readonly prefix: string;

  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(ReportsRepo) private readonly reports: ReportsRepo,
    @Inject(MediaService) private readonly media: MediaService,
    @Inject(AuditService) private readonly audit: AuditService,
    @Inject(RedisService) redis: RedisService,
    @Inject(ConfigService) config: ConfigService,
  ) {
    this.prefix = config.get<string>("JOB_QUEUE_PREFIX") ?? "linooks";
    this.connection = redis.client.duplicate({
      lazyConnect: true,
      maxRetriesPerRequest: null,
      enableOfflineQueue: true,
      commandTimeout: undefined,
    });
    this.connection.on("error", () => this.logger.warn("Report queue connection unavailable"));
    this.queue = new Queue(REPORT_EXPORT_QUEUE, {
      connection: this.connection,
      prefix: this.prefix,
    });
    this.queue.on("error", () => this.logger.warn("Report queue unavailable"));
  }

  async onModuleInit() {
    await this.queue.waitUntilReady();
    this.worker = new Worker(REPORT_EXPORT_QUEUE, (job) => this.process(job), {
      connection: this.connection,
      concurrency: 2,
      prefix: this.prefix,
    });
    this.worker.on("error", () => this.logger.warn("Report export worker unavailable"));
    await this.worker.waitUntilReady();
    await this.recover();
    this.timer = setInterval(
      () => void this.recover().catch(() => this.logger.warn("Report recovery deferred")),
      10_000,
    );
    this.timer.unref();
  }

  async onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
    await this.worker?.close();
    await this.queue.close();
    if (this.connection.status === "ready") await this.connection.quit();
    else this.connection.disconnect();
  }

  async create(principal: AuthPrincipal, input: ReportRequest, ip?: string): Promise<ExportJob> {
    const request = ReportRequest.parse({
      ...input,
      period: { preset: "custom", ...reportPeriod(input) },
    });
    const row = await this.database.db.transaction(async (tx) => {
      const scopeClassIds = await this.reports.scope(principal, request, tx);
      const [record] = await tx
        .insert(reportExports)
        .values({ ownerId: principal.user.id, request, status: "queued", scopeClassIds })
        .returning();
      await this.audit.record(
        {
          actorId: principal.user.id,
          action: "reports.export_queued",
          entity: "report_export",
          entityId: record.id,
          ip,
        },
        tx,
      );
      return record;
    });
    // The DB row is the durable intent. Redis outages cannot erase the request;
    // startup/periodic recovery resubmits it using the same BullMQ job ID.
    void this.enqueue(row.id).catch(() => this.logger.warn("Report export enqueue deferred"));
    return this.dto(row);
  }

  async status(principal: AuthPrincipal, id: string): Promise<ExportJob> {
    const [row] = await this.database.db
      .select()
      .from(reportExports)
      .where(eq(reportExports.id, id));
    if (!row) throw new NotFoundException();
    if (row.ownerId !== principal.user.id) throw new ForbiddenException();
    const currentIds = await this.reports.scope(principal, ReportRequest.parse(row.request));
    if (row.scopeClassIds.some((id) => !currentIds.includes(id))) throw new ForbiddenException();
    return this.dto(row);
  }

  private dto(row: ExportRecord): ExportJob {
    return ExportJob.parse({
      jobId: row.id,
      status: row.status,
      downloadUrl: row.status === "ready" && row.resultKey ? this.media.sign(row.resultKey) : null,
      createdAt: row.createdAt.toISOString(),
    });
  }

  private async enqueue(id: string) {
    const existing = await this.queue.getJob(id);
    if (existing) {
      const state = await existing.getState();
      if (state !== "completed" && state !== "failed") return;
      await existing.remove();
    }
    await this.queue.add(
      "report.export",
      { exportId: id },
      {
        jobId: id,
        attempts: 3,
        backoff: { type: "exponential", delay: 500 },
        removeOnComplete: { age: 3600, count: 500 },
        removeOnFail: { age: 86400, count: 500 },
      },
    );
  }

  private async recover() {
    if (this.sweeping) return;
    this.sweeping = true;
    try {
      const rows = await this.database.db
        .select({ id: reportExports.id })
        .from(reportExports)
        .where(inArray(reportExports.status, ["queued", "processing"]))
        .orderBy(asc(reportExports.updatedAt))
        .limit(100);
      for (const row of rows) await this.enqueue(row.id);
    } finally {
      this.sweeping = false;
    }
  }

  private async process(job: Job) {
    if (job.name !== "report.export") throw new Error("Unsupported report queue job");
    const id = Uuid.parse(job.data?.exportId);
    const row = await this.database.db.transaction(async (tx) => {
      const [record] = await tx
        .select()
        .from(reportExports)
        .where(eq(reportExports.id, id))
        .for("update");
      if (!record || record.status === "ready" || record.status === "failed") return null;
      await tx
        .update(reportExports)
        .set({ status: "processing", errorCode: null, updatedAt: new Date() })
        .where(eq(reportExports.id, id));
      return record;
    });
    if (!row) return;
    try {
      const [owner] = await this.database.db
        .select()
        .from(users)
        .where(and(eq(users.id, row.ownerId), eq(users.status, "active")));
      if (!owner) throw new ForbiddenException();
      const principal: AuthPrincipal = {
        user: AuthUser.parse({
          id: owner.id,
          role: owner.role,
          name: owner.username,
          email: owner.email,
          locale: owner.locale,
        }),
        sessionId: "report-worker",
        expiresAt: new Date().toISOString(),
      };
      const request = ReportRequest.parse(row.request);
      const result = await this.reports.report(principal, request, undefined, row.scopeClassIds);
      const key = await this.media.put(
        Buffer.from(reportCsv(result, request.metrics), "utf8"),
        "text/csv",
        "reports",
      );
      await this.database.db.transaction(async (tx) => {
        await tx
          .update(reportExports)
          .set({ status: "ready", resultKey: key, errorCode: null, updatedAt: new Date() })
          .where(eq(reportExports.id, id));
        await this.audit.record(
          {
            actorId: owner.id,
            action: "reports.export_ready",
            entity: "report_export",
            entityId: id,
          },
          tx,
        );
      });
    } catch (error) {
      const failed = job.attemptsMade + 1 >= (job.opts.attempts ?? 1);
      await this.database.db.transaction(async (tx) => {
        const updated = await tx
          .update(reportExports)
          .set({
            status: failed ? "failed" : "queued",
            errorCode: failed ? "EXPORT_FAILED" : null,
            updatedAt: new Date(),
          })
          .where(and(eq(reportExports.id, id), eq(reportExports.status, "processing")))
          .returning({ id: reportExports.id });
        if (failed && updated.length)
          await this.audit.record(
            {
              actorId: row.ownerId,
              action: "reports.export_failed",
              entity: "report_export",
              entityId: id,
            },
            tx,
          );
      });
      throw error;
    }
  }
}
