import {
  BookDetail,
  type BookListQuery,
  BookPage,
  BookSummary,
  Category,
  HomePayload,
  Level,
  type Locale,
  Pagination,
  QuizQuestionsPayload,
  SearchResult,
  VideoItem,
  WordEntry,
  listResponse,
} from "@linooks/contracts";
import { BadRequestException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import type { KidRecord } from "../../database/schema";
import { MediaService } from "../media/media.service";
import { type BookRow, BooksRepo } from "./books.repo";

const meta = (query: Pagination, total: number) => ({
  page: query.page,
  perPage: query.perPage,
  total,
  totalPages: Math.ceil(total / query.perPage),
});

@Injectable()
export class BooksService {
  constructor(
    @Inject(BooksRepo) private readonly repo: BooksRepo,
    @Inject(MediaService) private readonly media: MediaService,
  ) {}

  summary(row: BookRow): BookSummary {
    return BookSummary.parse({
      id: row.book.id,
      title: row.book.title,
      coverUrl: this.media.sign(row.book.coverKey ?? ""),
      languageCode: row.languageCode,
      levelCode: row.levelCode,
      ageRating: row.book.ageRating,
      readMinutes: row.book.readMinutes,
      pageCount: row.book.pageCount,
      rating: row.book.rating,
      hasAudio: row.hasAudio,
      hasParentVoice: false,
      hasQuiz: row.hasQuiz,
      status: row.book.status,
    });
  }

  async list(query: BookListQuery) {
    const { rows, total } = await this.repo.list(query);
    return listResponse(BookSummary).parse({
      data: rows.map((row) => this.summary(row)),
      meta: meta(query, total),
    });
  }

  async requireBook(id: number) {
    const row = await this.repo.find(id);
    if (!row) throw new NotFoundException();
    return row;
  }

  async detail(id: number, locale: Locale): Promise<BookDetail> {
    const row = await this.requireBook(id);
    const [categories, topics, quiz] = await Promise.all([
      this.repo.bookCategories(id),
      this.repo.bookTopics(id),
      this.repo.quiz(id),
    ]);
    return BookDetail.parse({
      ...this.summary(row),
      description: row.book.description,
      author:
        row.book.authorId && row.authorName
          ? { id: row.book.authorId, name: row.authorName }
          : null,
      publisher: row.publisherName,
      year: row.book.year,
      categories: categories.map(({ category }) => this.category(category)),
      topics: topics.map(({ title }) => title[locale] ?? title.en ?? ""),
      quiz: quiz?.questions.length
        ? { id: quiz.quiz.id, questionCount: quiz.questions.length }
        : null,
      seriesTitle: row.seriesTitle,
    });
  }

  async pages(id: number) {
    await this.requireBook(id);
    const rows = await this.repo.pages(id);
    if (rows.length === 0) throw new NotFoundException();
    return BookPage.array().parse(
      rows.map((page) => ({
        position: page.position,
        imageUrl: this.media.sign(page.imageKey),
        audioUrl: this.media.signNullable(page.audioKey),
        audioDurationMs: page.audioDurationMs,
        highlightMarks: page.highlightMarks,
        text: page.text,
      })),
    );
  }

  category(row: Awaited<ReturnType<BooksRepo["categories"]>>["rows"][number]): Category {
    return Category.parse({
      id: row.id,
      title: row.title,
      iconUrl: this.media.signNullable(row.iconUrl),
      order: row.order,
    });
  }

  async categories(query: Pagination) {
    const { rows, total } = await this.repo.categories(query);
    return listResponse(Category).parse({
      data: rows.map((row) => this.category(row)),
      meta: meta(query, total),
    });
  }
  async levels(query: Pagination) {
    const { rows, total } = await this.repo.levels(query);
    return listResponse(Level).parse({
      data: rows.map((row) => Level.parse(row)),
      meta: meta(query, total),
    });
  }

  async home(kid: KidRecord, locale: Locale): Promise<HomePayload> {
    const sections = await this.repo.sections();
    const last = await this.repo.continueReading(kid.id);
    const continueReading = last ? await this.repo.find(last.bookId) : undefined;
    const result = await Promise.all(
      sections.map(async (section) => {
        const ids = await this.repo.sectionBooks(section.id);
        const query: BookListQuery = {
          page: 1,
          perPage: 20,
          language: locale,
          section:
            section.type === "popular" || section.type === "new" || section.type === "by_level"
              ? section.type
              : undefined,
        };
        const { rows } = await this.repo.list(
          query,
          ids.length ? ids.map((row) => row.bookId) : undefined,
          section.type === "by_level" ? kid.levelId : undefined,
        );
        return {
          id: section.id,
          type: section.type,
          title: section.title,
          order: section.order,
          books: rows
            .filter((row) => section.type !== "by_level" || row.book.levelId === kid.levelId)
            .map((row) => this.summary(row)),
        };
      }),
    );
    return HomePayload.parse({
      greetingName: kid.name,
      continueReading: continueReading ? this.summary(continueReading) : null,
      sections: result,
    });
  }

  async search(query: BookListQuery, locale: Locale): Promise<SearchResult> {
    const q = query.q?.trim();
    if (!q) throw new BadRequestException();
    const [books, categories] = await Promise.all([
      this.repo.list({ ...query, page: 1, perPage: 20, q }),
      this.repo.categories({ page: 1, perPage: 20 }, q, locale),
    ]);
    return SearchResult.parse({
      books: books.rows.map((row) => this.summary(row)),
      categories: categories.rows.map((row) => this.category(row)),
    });
  }

  async videos(query: Pagination) {
    const { rows, total } = await this.repo.videos(query);
    return listResponse(VideoItem).parse({
      data: rows.map((row) => ({
        id: row.id,
        title: row.title,
        thumbnailUrl: this.media.sign(row.thumbnailKey),
        streamUrl: this.media.sign(row.streamUrl),
        durationSec: row.durationSec,
        ageRating: row.ageRating,
      })),
      meta: meta(query, total),
    });
  }

  async word(word: string): Promise<WordEntry> {
    if (!word.trim() || word.length > 120) throw new BadRequestException();
    const row = await this.repo.word(word.trim().normalize("NFC"));
    if (!row) throw new NotFoundException();
    return WordEntry.parse({
      id: row.entry.id,
      word: row.entry.word,
      definition: row.entry.definition,
      imageUrl: this.media.signNullable(row.entry.imageUrl),
      pronunciationUrl: this.media.signNullable(row.entry.pronunciationUrl),
      level: row.levelCode,
    });
  }

  async quiz(id: number): Promise<QuizQuestionsPayload> {
    await this.requireBook(id);
    const found = await this.repo.quiz(id);
    if (!found?.questions.length) throw new NotFoundException();
    return QuizQuestionsPayload.parse({
      quiz: {
        id: found.quiz.id,
        bookId: id,
        title: found.quiz.title,
        questionCount: found.questions.length,
        points: found.quiz.points,
        passingScore: found.quiz.passingScore,
      },
      questions: found.questions.map((question) => ({
        id: question.id,
        position: question.position,
        type: question.type,
        text: question.text,
        imageUrl: this.media.signNullable(question.imageUrl),
        choices: found.choices
          .filter((choice) => choice.questionId === question.id)
          .map((choice) => ({ id: choice.id, text: choice.text })),
      })),
    });
  }
}
