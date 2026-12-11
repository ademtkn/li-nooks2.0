import {
  ClassRoom,
  type Pagination,
  ReportRequest,
  ReportResult,
  listResponse,
} from "@linooks/contracts";
import { ForbiddenException, Inject, Injectable } from "@nestjs/common";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { DatabaseService } from "../../database/database.service";
import {
  classKids,
  classes,
  deputyProfiles,
  kids,
  schools,
  teacherProfiles,
} from "../../database/schema";
import { AuditService } from "../audit/audit.service";
import type { AuthPrincipal } from "../auth/auth.service";
import { emptyReport, reportPeriod } from "./reports.rules";

type Transaction = Parameters<Parameters<DatabaseService["db"]["transaction"]>[0]>[0];

@Injectable()
export class ReportsRepo {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  async scope(
    principal: AuthPrincipal,
    request: ReportRequest,
    tx: Pick<DatabaseService["db"], "select"> = this.database.db,
  ) {
    const role = principal.user.role;
    if (!["teacher", "deputy", "admin"].includes(role)) throw new ForbiddenException();
    let schoolId: number | undefined;
    let teacherId: number | undefined;
    if (role === "teacher") {
      const [profile] = await tx
        .select()
        .from(teacherProfiles)
        .where(eq(teacherProfiles.userId, principal.user.id));
      if (!profile) throw new ForbiddenException();
      schoolId = profile.schoolId;
      teacherId = profile.id;
    } else if (role === "deputy") {
      const [profile] = await tx
        .select()
        .from(deputyProfiles)
        .where(eq(deputyProfiles.userId, principal.user.id));
      if (!profile) throw new ForbiddenException();
      schoolId = profile.schoolId;
    }
    if (request.schoolId !== undefined && schoolId !== undefined && request.schoolId !== schoolId)
      throw new ForbiddenException();
    const selectedSchool = request.schoolId ?? schoolId;
    if (selectedSchool !== undefined) {
      const [school] = await tx
        .select({ id: schools.id })
        .from(schools)
        .where(and(eq(schools.id, selectedSchool), eq(schools.status, "active")));
      if (!school) throw new ForbiddenException();
    }
    const rows = await tx
      .select({ id: classes.id })
      .from(classes)
      .innerJoin(schools, eq(schools.id, classes.schoolId))
      .where(
        and(
          eq(classes.status, "active"),
          eq(schools.status, "active"),
          selectedSchool === undefined ? undefined : eq(classes.schoolId, selectedSchool),
          teacherId === undefined ? undefined : eq(classes.teacherId, teacherId),
          request.classId === undefined ? undefined : eq(classes.id, request.classId),
        ),
      );
    if (request.classId !== undefined && !rows.some((row) => row.id === request.classId))
      throw new ForbiddenException();
    return rows.map((row) => row.id);
  }

  async report(
    principal: AuthPrincipal,
    request: ReportRequest,
    ip?: string,
    frozenClassIds?: number[],
  ) {
    const period = reportPeriod(request);
    return this.database.db.transaction(
      async (tx) => {
        const currentIds = await this.scope(principal, request, tx);
        if (frozenClassIds?.some((id) => !currentIds.includes(id))) throw new ForbiddenException();
        const ids = frozenClassIds ?? currentIds;
        const result = ids.length
          ? await this.aggregate(tx, request, period, ids)
          : emptyReport(request, period);
        await this.audit.record(
          { actorId: principal.user.id, action: "reports.generate", entity: "report", ip },
          tx,
        );
        return result;
      },
      { isolationLevel: "repeatable read" },
    );
  }

  async listClasses(principal: AuthPrincipal, page: Pagination) {
    return this.database.db.transaction(
      async (tx) => {
        const ids = await this.scope(
          principal,
          ReportRequest.parse({ period: { preset: "today" }, metrics: ["books_read"] }),
          tx,
        );
        const data = ids.length
          ? await tx
              .select({
                id: classes.id,
                name: classes.name,
                code: classes.classCode,
                grade: classes.grade,
                teacherId: classes.teacherId,
                schoolId: classes.schoolId,
                languageId: classes.languageId,
                status: classes.status,
                kidCount: sql<number>`count(distinct ${kids.id})`.mapWith(Number),
              })
              .from(classes)
              .leftJoin(
                classKids,
                and(eq(classKids.classId, classes.id), eq(classKids.status, "active")),
              )
              .leftJoin(kids, and(eq(kids.id, classKids.kidId), eq(kids.status, "active")))
              .where(inArray(classes.id, ids))
              .groupBy(classes.id)
              .orderBy(asc(classes.name), asc(classes.id))
              .limit(page.perPage)
              .offset((page.page - 1) * page.perPage)
          : [];
        return listResponse(ClassRoom).parse({
          data,
          meta: {
            page: page.page,
            perPage: page.perPage,
            total: ids.length,
            totalPages: Math.ceil(ids.length / page.perPage),
          },
        });
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    );
  }

  private async aggregate(
    tx: Transaction,
    request: ReportRequest,
    period: { from: string; to: string },
    ids: number[],
  ) {
    const classIds = sql.join(
      ids.map((id) => sql`${id}`),
      sql`, `,
    );
    const bookFilter = sql`(${request.bookId ?? null}::integer IS NULL OR b.id = ${request.bookId ?? null}) AND (${request.levelCode ?? null}::text IS NULL OR l.code = ${request.levelCode ?? null})`;
    // reading_logs.class_id preserves the class at open time. Quizzes have no class snapshot;
    // their aggregates are restricted to the caller's current active roster, never all kids.
    const rows = await tx.execute(sql`
      WITH scoped_kids AS (
        SELECT DISTINCT ck.kid_id FROM class_kids ck JOIN kids k ON k.id = ck.kid_id
        WHERE ck.class_id IN (${classIds}) AND ck.status = 'active' AND k.status = 'active'
      ), events AS (
        SELECT r.kid_id, coalesce(r.finished_at, r.updated_at) AS at,
          CASE WHEN r.completed AND r.mode = 'read' THEN 1 ELSE 0 END AS books_read,
          CASE WHEN r.mode = 'listen' THEN r.seconds_spent ELSE 0 END AS listen_seconds,
          r.pages_read, 0 AS quizzes_taken, NULL::float8 AS score, 0 AS coins_earned, true AS activity
        FROM reading_logs r JOIN books b ON b.id = r.book_id JOIN levels l ON l.id = b.level_id JOIN kids k ON k.id = r.kid_id
        WHERE r.class_id IN (${classIds}) AND k.status = 'active' AND ${bookFilter}
        UNION ALL
        SELECT q.kid_id, q.created_at, 0, 0, 0, 1, q.score_percent, 0, true
        FROM quiz_attempts q JOIN quizzes z ON z.id = q.quiz_id JOIN books b ON b.id = z.book_id JOIN levels l ON l.id = b.level_id
        WHERE q.kid_id IN (SELECT kid_id FROM scoped_kids) AND ${bookFilter}
        UNION ALL
        SELECT c.kid_id, c.created_at, 0, 0, 0, 0, NULL::float8, c.amount, false
        FROM coin_transactions c
        LEFT JOIN reading_logs r ON c.ref_type = 'reading_log' AND c.ref_id = r.id
        LEFT JOIN quizzes z ON c.ref_type = 'quiz' AND c.ref_id = z.id
        LEFT JOIN books b ON b.id = coalesce(r.book_id, z.book_id)
        LEFT JOIN levels l ON l.id = b.level_id
        WHERE c.action = 'earn' AND ${bookFilter} AND (
          (c.ref_type = 'reading_log' AND r.class_id IN (${classIds}) AND EXISTS (SELECT 1 FROM kids k WHERE k.id=c.kid_id AND k.status='active'))
          OR (c.ref_type = 'quiz' AND c.kid_id IN (SELECT kid_id FROM scoped_kids))
        )
      ), bounded AS (
        SELECT *, to_char(date_trunc(${request.groupBy}, at AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS bucket
        FROM events WHERE at >= ${period.from}::timestamptz AND at <= ${period.to}::timestamptz
      )
      SELECT bucket AS label, false AS total, sum(books_read) AS books_read, floor(sum(listen_seconds)/60.0) AS listen_minutes,
        sum(pages_read) AS pages_read, sum(quizzes_taken) AS quizzes_taken, coalesce(avg(score),0) AS avg_quiz_score,
        sum(coins_earned) AS coins_earned, count(DISTINCT kid_id) FILTER (WHERE activity) AS active_kids
      FROM bounded GROUP BY bucket
      UNION ALL
      SELECT '' AS label, true AS total, coalesce(sum(books_read),0), floor(coalesce(sum(listen_seconds),0)/60.0),
        coalesce(sum(pages_read),0), coalesce(sum(quizzes_taken),0), coalesce(avg(score),0),
        coalesce(sum(coins_earned),0), count(DISTINCT kid_id) FILTER (WHERE activity)
      FROM bounded ORDER BY total, label`);
    const values = (row: Record<string, unknown>) =>
      Object.fromEntries(
        request.metrics.map((metric) => [metric, Math.round(Number(row[metric]) * 100) / 100]),
      );
    const total = rows.find((row) => row.total === true);
    return ReportResult.parse({
      title: "Reading report",
      period,
      rows: rows
        .filter((row) => row.total === false)
        .map((row) => ({ label: row.label, values: values(row) })),
      totals: total ? values(total) : emptyReport(request, period).totals,
    });
  }
}
