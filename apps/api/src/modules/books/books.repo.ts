import type { BookListQuery, Locale } from "@linooks/contracts";
import { Inject, Injectable } from "@nestjs/common";
import {
  type SQL,
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  getTableColumns,
  ilike,
  inArray,
  sql,
} from "drizzle-orm";
import { DatabaseService } from "../../database/database.service";
import {
  authors,
  bookCategories,
  bookPages,
  bookTopics,
  books,
  categories,
  homeSectionBooks,
  homeSections,
  languages,
  levels,
  publishers,
  quizChoices,
  quizQuestions,
  quizzes,
  readingLogs,
  series,
  topics,
  videos,
  words,
} from "../../database/schema";

const contains = (text: string) => `%${text.replace(/[\\%_]/g, "\\$&")}%`;
export const bookSelection = {
  book: books,
  languageCode: languages.code,
  levelCode: levels.code,
  authorName: authors.name,
  publisherName: publishers.name,
  seriesTitle: series.title,
  hasAudio: sql<boolean>`exists(select 1 from book_pages p where p.book_id = ${books.id} and p.audio_key is not null)`,
  hasQuiz: sql<boolean>`exists(select 1 from quizzes q join quiz_questions qq on qq.quiz_id=q.id where q.book_id=${books.id})`,
};

@Injectable()
export class BooksRepo {
  constructor(@Inject(DatabaseService) private readonly database: DatabaseService) {}

  private joined(executor: Pick<DatabaseService["db"], "select"> = this.database.db) {
    return executor
      .select(bookSelection)
      .from(books)
      .innerJoin(languages, eq(languages.id, books.languageId))
      .innerJoin(levels, eq(levels.id, books.levelId))
      .leftJoin(authors, eq(authors.id, books.authorId))
      .leftJoin(publishers, eq(publishers.id, books.publisherId))
      .leftJoin(series, eq(series.id, books.seriesId));
  }

  async list(query: BookListQuery, allowedIds?: number[], levelId?: number) {
    return this.database.db.transaction(
      async (tx) => {
        const conditions: (SQL | undefined)[] = [eq(books.status, "published")];
        if (query.language) conditions.push(eq(languages.code, query.language));
        if (query.level) conditions.push(eq(levels.code, query.level));
        if (query.q?.trim()) conditions.push(ilike(books.title, contains(query.q.trim())));
        if (query.categoryId)
          conditions.push(
            query.categoryId > 2_147_483_647
              ? sql`false`
              : exists(
                  this.database.db
                    .select({ id: bookCategories.id })
                    .from(bookCategories)
                    .where(
                      and(
                        eq(bookCategories.bookId, books.id),
                        eq(bookCategories.categoryId, query.categoryId),
                      ),
                    ),
                ),
          );
        if (allowedIds)
          conditions.push(allowedIds.length ? inArray(books.id, allowedIds) : sql`false`);
        if (levelId !== undefined) conditions.push(eq(books.levelId, levelId));
        const where = and(...conditions);
        const [totalRow] = await tx
          .select({ total: count() })
          .from(books)
          .innerJoin(languages, eq(languages.id, books.languageId))
          .innerJoin(levels, eq(levels.id, books.levelId))
          .where(where);
        const order =
          query.section === "popular"
            ? [
                desc(
                  sql<number>`(select count(*) from reading_logs r where r.book_id=${books.id} and r.completed=true)`,
                ),
                desc(books.rating),
                desc(books.id),
              ]
            : query.section === "by_level"
              ? [asc(levels.minAge), asc(books.levelId), asc(books.id)]
              : [desc(books.publishedAt), desc(books.id)];
        const rows = await this.joined(tx)
          .where(where)
          .orderBy(...order)
          .limit(query.perPage)
          .offset(Math.min(Number.MAX_SAFE_INTEGER, (query.page - 1) * query.perPage));
        return { rows, total: totalRow?.total ?? 0 };
      },
      { isolationLevel: "repeatable read", accessMode: "read only" },
    );
  }

  async find(id: number) {
    const [row] = await this.joined()
      .where(and(eq(books.id, id), eq(books.status, "published")))
      .limit(1);
    return row as typeof row | undefined;
  }

  pages(bookId: number) {
    return this.database.db
      .select(getTableColumns(bookPages))
      .from(bookPages)
      .innerJoin(books, eq(books.id, bookPages.bookId))
      .where(and(eq(bookPages.bookId, bookId), eq(books.status, "published")))
      .orderBy(asc(bookPages.position));
  }
  bookCategories(bookId: number) {
    return this.database.db
      .select({ category: categories })
      .from(bookCategories)
      .innerJoin(categories, eq(categories.id, bookCategories.categoryId))
      .where(eq(bookCategories.bookId, bookId))
      .orderBy(asc(categories.order), asc(categories.id));
  }
  bookTopics(bookId: number) {
    return this.database.db
      .select({ title: topics.title })
      .from(bookTopics)
      .innerJoin(topics, eq(topics.id, bookTopics.topicId))
      .where(eq(bookTopics.bookId, bookId))
      .orderBy(asc(topics.id));
  }

  async quiz(bookId: number) {
    const [quiz] = await this.database.db
      .select()
      .from(quizzes)
      .where(eq(quizzes.bookId, bookId))
      .orderBy(asc(quizzes.id))
      .limit(1);
    if (!quiz) return undefined;
    const questions = await this.database.db
      .select()
      .from(quizQuestions)
      .where(eq(quizQuestions.quizId, quiz.id))
      .orderBy(asc(quizQuestions.position));
    const choices = questions.length
      ? await this.database.db
          .select({
            id: quizChoices.id,
            questionId: quizChoices.questionId,
            text: quizChoices.text,
            position: quizChoices.position,
          })
          .from(quizChoices)
          .where(
            inArray(
              quizChoices.questionId,
              questions.map((q) => q.id),
            ),
          )
          .orderBy(asc(quizChoices.position))
      : [];
    return { quiz, questions, choices };
  }

  async categories(
    query: { page: number; perPage: number },
    search?: string,
    locale: Locale = "en",
  ) {
    const where = search
      ? ilike(sql<string>`${categories.title}->>${locale}`, contains(search))
      : undefined;
    const [total] = await this.database.db.select({ total: count() }).from(categories).where(where);
    const rows = await this.database.db
      .select()
      .from(categories)
      .where(where)
      .orderBy(asc(categories.order), asc(categories.id))
      .limit(query.perPage)
      .offset(Math.min(Number.MAX_SAFE_INTEGER, (query.page - 1) * query.perPage));
    return { rows, total: total?.total ?? 0 };
  }

  async levels(query: { page: number; perPage: number }) {
    const [total] = await this.database.db.select({ total: count() }).from(levels);
    const rows = await this.database.db
      .select()
      .from(levels)
      .orderBy(asc(levels.minAge), asc(levels.id))
      .limit(query.perPage)
      .offset(Math.min(Number.MAX_SAFE_INTEGER, (query.page - 1) * query.perPage));
    return { rows, total: total?.total ?? 0 };
  }

  sections() {
    return this.database.db
      .select()
      .from(homeSections)
      .where(eq(homeSections.status, "active"))
      .orderBy(asc(homeSections.order), asc(homeSections.id));
  }
  sectionBooks(sectionId: number) {
    return this.database.db
      .select({ bookId: homeSectionBooks.bookId })
      .from(homeSectionBooks)
      .where(eq(homeSectionBooks.sectionId, sectionId));
  }

  async continueReading(kidId: number) {
    const [row] = await this.database.db
      .select({ bookId: readingLogs.bookId })
      .from(readingLogs)
      .innerJoin(books, eq(books.id, readingLogs.bookId))
      .where(
        and(
          eq(readingLogs.kidId, kidId),
          eq(readingLogs.completed, false),
          eq(books.status, "published"),
        ),
      )
      .orderBy(desc(readingLogs.updatedAt), desc(readingLogs.id))
      .limit(1);
    return row;
  }

  async videos(query: { page: number; perPage: number }) {
    const where = eq(videos.status, "active");
    const [total] = await this.database.db.select({ total: count() }).from(videos).where(where);
    const rows = await this.database.db
      .select()
      .from(videos)
      .where(where)
      .orderBy(desc(videos.id))
      .limit(query.perPage)
      .offset(Math.min(Number.MAX_SAFE_INTEGER, (query.page - 1) * query.perPage));
    return { rows, total: total?.total ?? 0 };
  }

  async word(word: string) {
    const [row] = await this.database.db
      .select({ entry: words, levelCode: levels.code })
      .from(words)
      .leftJoin(levels, eq(levels.id, words.levelId))
      .where(sql`lower(${words.word})=lower(${word})`)
      .orderBy(asc(words.id))
      .limit(1);
    return row as typeof row | undefined;
  }
}

export type BookRow = NonNullable<Awaited<ReturnType<BooksRepo["find"]>>>;
