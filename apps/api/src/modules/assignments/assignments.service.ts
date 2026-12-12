import {
  Assignment,
  type AssignmentStatus,
  type Pagination,
  listResponse,
} from "@linooks/contracts";
import { BadRequestException, Inject, Injectable } from "@nestjs/common";
import { and, count, desc, eq, sql } from "drizzle-orm";
import { DatabaseService } from "../../database/database.service";
import {
  type KidRecord,
  assignmentKids,
  assignments,
  authors,
  books,
  languages,
  levels,
  publishers,
  series,
  teacherProfiles,
  users,
} from "../../database/schema";
import { bookSelection } from "../books/books.repo";
import { BooksService } from "../books/books.service";

export function assignmentDueDate(date: Date | null): string | null {
  // No numeric coercion/default: an absent date stays null; corrupt dates fail visibly.
  return date === null ? null : date.toISOString();
}
export function assignmentState(
  status: AssignmentStatus,
  dueDate: Date | null,
  now = new Date(),
): AssignmentStatus {
  assignmentDueDate(dueDate);
  return status !== "completed" && dueDate !== null && dueDate.getTime() < now.getTime()
    ? "overdue"
    : status;
}

@Injectable()
export class AssignmentsService {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(BooksService) private readonly booksService: BooksService,
  ) {}
  async list(page: Pagination, kid: KidRecord) {
    const offset = (page.page - 1) * page.perPage;
    if (!Number.isSafeInteger(offset) || offset < 0 || offset > 2_147_483_647)
      throw new BadRequestException();
    const scope = and(
      eq(assignmentKids.kidId, kid.id),
      eq(books.status, "published"),
      sql`exists (
      select 1 from class_kids ck join classes c on c.id=ck.class_id join schools s on s.id=c.school_id
      join teacher_profiles tp on tp.user_id=${assignments.assignedBy}
      where ck.kid_id=${kid.id} and ck.status='active' and c.status='active' and s.status='active'
      and tp.school_id=c.school_id
      and ((${assignments.classId} is not null and c.id=${assignments.classId})
        or (${assignments.classId} is null and c.teacher_id=tp.id))
    )`,
    );
    return this.database.db.transaction(
      async (tx) => {
        const [total] = await tx
          .select({ value: count() })
          .from(assignments)
          .innerJoin(assignmentKids, eq(assignmentKids.assignmentId, assignments.id))
          .innerJoin(books, eq(books.id, assignments.bookId))
          .where(scope);
        const rows = await tx
          .select({
            ...bookSelection,
            assignment: assignments,
            kidStatus: assignmentKids.status,
            assignedByName: sql<string>`coalesce(${teacherProfiles.name}, ${users.username})`,
          })
          .from(assignments)
          .innerJoin(assignmentKids, eq(assignmentKids.assignmentId, assignments.id))
          .innerJoin(books, eq(books.id, assignments.bookId))
          .innerJoin(languages, eq(languages.id, books.languageId))
          .innerJoin(levels, eq(levels.id, books.levelId))
          .innerJoin(users, eq(users.id, assignments.assignedBy))
          .leftJoin(teacherProfiles, eq(teacherProfiles.userId, users.id))
          .leftJoin(authors, eq(authors.id, books.authorId))
          .leftJoin(publishers, eq(publishers.id, books.publisherId))
          .leftJoin(series, eq(series.id, books.seriesId))
          .where(scope)
          .orderBy(desc(assignments.createdAt), desc(assignments.id))
          .limit(page.perPage)
          .offset(offset);
        const now = new Date();
        return listResponse(Assignment).parse({
          data: rows.map((row) => ({
            id: row.assignment.id,
            title: row.assignment.title,
            book: this.booksService.summary(row),
            classId: row.assignment.classId,
            kidIds: [kid.id],
            quizRequired: row.assignment.quizRequired,
            dueDate: assignmentDueDate(row.assignment.dueDate),
            assignedByName: row.assignedByName,
            createdAt: row.assignment.createdAt.toISOString(),
            status: assignmentState(row.kidStatus, row.assignment.dueDate, now),
            progress: { completed: row.kidStatus === "completed" ? 1 : 0, total: 1 },
          })),
          meta: { ...page, total: total.value, totalPages: Math.ceil(total.value / page.perPage) },
        });
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    );
  }
}
