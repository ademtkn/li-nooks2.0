import type {
  CompleteLogRequest,
  OpenLogRequest,
  Pagination,
  ProgressRequest,
} from "@linooks/contracts";
import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { and, asc, count, desc, eq, sql } from "drizzle-orm";
import { DatabaseService } from "../../database/database.service";
import {
  type KidRecord,
  badgeAwards,
  bookPages,
  books,
  classKids,
  classes,
  jobOutbox,
  kids,
  quizAttempts,
  readingLogs,
} from "../../database/schema";
import { AuditService } from "../audit/audit.service";
import { RewardsService } from "../rewards/rewards.service";
import { completionProgress, nextProgress } from "./reading.rules";

type Transaction = Parameters<Parameters<DatabaseService["db"]["transaction"]>[0]>[0];

@Injectable()
export class ReadingRepo {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(AuditService) private readonly audit: AuditService,
    @Inject(RewardsService) private readonly rewards: RewardsService,
  ) {}

  private async lockKid(tx: Transaction, context: KidRecord): Promise<void> {
    const [current] = await tx
      .select({ pinHash: kids.pinHash })
      .from(kids)
      .where(
        and(
          eq(kids.id, context.id),
          eq(kids.parentId, context.parentId),
          eq(kids.status, "active"),
        ),
      )
      .for("update");
    // Serializes a concurrent PIN change with reading writes and rejects a stale proof.
    if (!current || current.pinHash !== context.pinHash) throw new ForbiddenException();
  }

  async open(input: OpenLogRequest, kid: KidRecord, actorId: string, ip?: string): Promise<number> {
    return this.database.db.transaction(async (tx) => {
      await this.lockKid(tx, kid);
      const [book] = await tx
        .select()
        .from(books)
        .where(and(eq(books.id, input.bookId), eq(books.status, "published")))
        .for("share");
      if (!book) throw new NotFoundException();
      const pages = await tx
        .select({ position: bookPages.position, audioKey: bookPages.audioKey })
        .from(bookPages)
        .where(eq(bookPages.bookId, book.id))
        .orderBy(asc(bookPages.position));
      if (
        pages.length !== book.pageCount ||
        pages.some((page, index) => page.position !== index + 1)
      )
        throw new ConflictException();
      if (input.mode === "listen" && pages.some((page) => !page.audioKey))
        throw new ConflictException();
      const [enrollment] = await tx
        .select({ classId: classKids.classId })
        .from(classKids)
        .innerJoin(classes, eq(classes.id, classKids.classId))
        .where(
          and(
            eq(classKids.kidId, kid.id),
            eq(classKids.status, "active"),
            eq(classes.status, "active"),
          ),
        )
        .orderBy(desc(classKids.joinedAt), asc(classKids.classId))
        .limit(1);
      const [log] = await tx
        .insert(readingLogs)
        .values({
          kidId: kid.id,
          bookId: book.id,
          mode: input.mode,
          source: input.source,
          classId: enrollment?.classId ?? null,
        })
        .returning({ id: readingLogs.id });
      await this.audit.record(
        { actorId, action: "reading.open", entity: "reading_log", entityId: String(log.id), ip },
        tx,
      );
      return log.id;
    });
  }

  private async lockLog(tx: Transaction, id: number, kid: KidRecord) {
    await this.lockKid(tx, kid);
    const [log] = await tx
      .select()
      .from(readingLogs)
      .where(and(eq(readingLogs.id, id), eq(readingLogs.kidId, kid.id)))
      .for("update");
    if (!log) throw new NotFoundException();
    // Existing sessions can finish even if a book has since been archived.
    const [book] = await tx
      .select({ pageCount: books.pageCount })
      .from(books)
      .where(eq(books.id, log.bookId))
      .for("share");
    if (!book) throw new NotFoundException();
    return { log, pageCount: book.pageCount };
  }

  async progress(
    id: number,
    input: ProgressRequest,
    kid: KidRecord,
    actorId: string,
    ip?: string,
  ): Promise<void> {
    await this.database.db.transaction(async (tx) => {
      const { log, pageCount } = await this.lockLog(tx, id, kid);
      const changes = nextProgress(log, input, pageCount);
      await tx
        .update(readingLogs)
        .set({ ...changes, updatedAt: new Date() })
        .where(eq(readingLogs.id, id));
      await this.audit.record(
        { actorId, action: "reading.progress", entity: "reading_log", entityId: String(id), ip },
        tx,
      );
    });
  }

  async complete(
    id: number,
    input: CompleteLogRequest,
    kid: KidRecord,
    actorId: string,
    ip?: string,
  ) {
    return this.database.db.transaction(async (tx) => {
      const { log, pageCount } = await this.lockLog(tx, id, kid);
      const changes = completionProgress(log, input, pageCount);
      const reference = { reason: "reading_completed", refType: "reading_log", refId: id };
      if (!changes)
        return (
          (await this.rewards.readByRef(tx, kid.id, reference)) ?? { coinsEarned: 0, newBadges: [] }
        );
      const now = new Date();
      await tx
        .update(readingLogs)
        .set({ ...changes, completed: true, finishedAt: now, updatedAt: now })
        .where(eq(readingLogs.id, id));
      const reward = await this.rewards.grant(tx, kid.id, {
        ...reference,
        action: "reading_complete",
      });
      // This event is a notification: the transaction has already credited the ledger.
      await tx
        .insert(jobOutbox)
        .values({ topic: "reading.reward", payload: { logId: id, kidId: kid.id, credited: true } });
      await this.audit.record(
        { actorId, action: "reading.complete", entity: "reading_log", entityId: String(id), ip },
        tx,
      );
      return reward;
    });
  }

  async list(kidId: number, page: Pagination) {
    return this.database.db.transaction(
      async (tx) => {
        const [total] = await tx
          .select({ value: count() })
          .from(readingLogs)
          .where(eq(readingLogs.kidId, kidId));
        const data = await tx
          .select({
            log: readingLogs,
            title: sql<
              string | null
            >`case when ${books.status}='published' then ${books.title} else (select r.snapshot->'book'->>'title' from book_revisions r where r.book_id=${books.id} and r.snapshot->'book'->>'status'='published' order by r.version desc limit 1) end`,
            coverKey: sql<
              string | null
            >`case when ${books.status}='published' then ${books.coverKey} else (select r.snapshot->'book'->>'coverKey' from book_revisions r where r.book_id=${books.id} and r.snapshot->'book'->>'status'='published' order by r.version desc limit 1) end`,
          })
          .from(readingLogs)
          .innerJoin(books, eq(books.id, readingLogs.bookId))
          .where(eq(readingLogs.kidId, kidId))
          .orderBy(desc(readingLogs.startedAt), desc(readingLogs.id))
          .limit(page.perPage)
          .offset((page.page - 1) * page.perPage);
        return { data, total: total.value };
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    );
  }

  async stats(kidId: number) {
    return this.database.db.transaction(
      async (tx) => {
        const [totals] = await tx
          .select({
            booksRead:
              sql<number>`coalesce(sum(case when ${readingLogs.completed} and ${readingLogs.mode} = 'read' then 1 else 0 end), 0)`.mapWith(
                Number,
              ),
            booksListened:
              sql<number>`coalesce(sum(case when ${readingLogs.completed} and ${readingLogs.mode} = 'listen' then 1 else 0 end), 0)`.mapWith(
                Number,
              ),
            pagesRead: sql<number>`coalesce(sum(${readingLogs.pagesRead}), 0)`.mapWith(Number),
            listenMinutes:
              sql<number>`floor(coalesce(sum(case when ${readingLogs.mode} = 'listen' then ${readingLogs.secondsSpent} else 0 end), 0) / 60.0)`.mapWith(
                Number,
              ),
          })
          .from(readingLogs)
          .where(eq(readingLogs.kidId, kidId));
        const [quizzes] = await tx
          .select({ value: count() })
          .from(quizAttempts)
          .where(eq(quizAttempts.kidId, kidId));
        const [badges] = await tx
          .select({ value: count() })
          .from(badgeAwards)
          .where(eq(badgeAwards.kidId, kidId));
        // Each cumulative log belongs to its last activity day. The schema has no per-page event timestamps.
        const day = sql<string>`to_char(coalesce(${readingLogs.finishedAt}, ${readingLogs.updatedAt}) at time zone 'UTC', 'YYYY-MM-DD')`;
        const daily = await tx
          .select({
            date: day,
            minutesRead: sql<number>`floor(sum(${readingLogs.secondsSpent}) / 60.0)`.mapWith(
              Number,
            ),
            pagesRead: sql<number>`sum(${readingLogs.pagesRead})`.mapWith(Number),
            booksFinished:
              sql<number>`sum(case when ${readingLogs.completed} then 1 else 0 end)`.mapWith(
                Number,
              ),
          })
          .from(readingLogs)
          .where(eq(readingLogs.kidId, kidId))
          .groupBy(day)
          .orderBy(desc(day))
          .limit(30);
        return {
          ...totals,
          quizzesTaken: quizzes.value,
          badgesEarned: badges.value,
          daily: daily.reverse(),
        };
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    );
  }
}
