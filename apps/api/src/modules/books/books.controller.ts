import {
  BookDetail,
  type BookListQuery,
  BookPage,
  BookSummary,
  Category,
  HomePayload,
  Level,
  type Pagination,
  QuizQuestionsPayload,
  SearchResult,
  VideoItem,
  WordEntry,
  listResponse,
} from "@linooks/contracts";
import { Controller, Get, Headers, Inject, Param, Query, Req, UseGuards } from "@nestjs/common";
import type { FastifyRequest } from "fastify";
import { requestLocale } from "../../common/request-locale";
import { BookQueryPipe, PaginationPipe } from "../../common/validation/contract-query.pipe";
import { IdPipe } from "../../common/validation/id.pipe";
import { ZodResponse } from "../../common/validation/zod-response.interceptor";
import type { KidRecord } from "../../database/schema";
import { type AuthenticatedRequest, Public, Roles } from "../auth/auth.decorators";
import { CurrentKid } from "../kids/kid-context.decorator";
import { KidContextGuard } from "../kids/kid-context.guard";
import { BooksService } from "./books.service";

@Controller()
export class BooksController {
  constructor(@Inject(BooksService) private readonly books: BooksService) {}

  @Get("books")
  @Roles("parent", "teacher", "admin")
  @ZodResponse(listResponse(BookSummary))
  list(@Query(new BookQueryPipe()) query: BookListQuery) {
    return this.books.list(query);
  }

  @Get("books/:id")
  @Roles("parent", "teacher", "admin")
  @ZodResponse(BookDetail)
  detail(@Param("id", new IdPipe()) id: number, @Req() request: AuthenticatedRequest) {
    return this.books.detail(
      id,
      requestLocale(request.headers["accept-language"], request.auth.user.locale),
    );
  }

  @Get("books/:id/pages")
  @Roles("parent")
  @UseGuards(KidContextGuard)
  @ZodResponse(BookPage.array().transform((pages) => ({ pages })))
  pages(@Param("id", new IdPipe()) id: number) {
    return this.books.pages(id);
  }

  @Public()
  @Get("categories")
  @ZodResponse(listResponse(Category))
  categories(@Query(new PaginationPipe()) query: Pagination) {
    return this.books.categories(query);
  }

  @Public()
  @Get("levels")
  @ZodResponse(listResponse(Level))
  levels(@Query(new PaginationPipe()) query: Pagination) {
    return this.books.levels(query);
  }

  @Get("home")
  @Roles("parent")
  @UseGuards(KidContextGuard)
  @ZodResponse(HomePayload)
  home(@CurrentKid() kid: KidRecord, @Req() request: AuthenticatedRequest) {
    return this.books.home(
      kid,
      requestLocale(request.headers["accept-language"], request.auth.user.locale),
    );
  }

  @Public()
  @Get("search")
  @ZodResponse(SearchResult)
  search(
    @Query(new BookQueryPipe()) query: BookListQuery,
    @Headers("accept-language") header: string | undefined,
  ) {
    return this.books.search(query, requestLocale(header));
  }

  @Get("videos")
  @Roles("parent")
  @UseGuards(KidContextGuard)
  @ZodResponse(listResponse(VideoItem))
  videos(@Query(new PaginationPipe()) query: Pagination) {
    return this.books.videos(query);
  }

  @Get("words/:word")
  @Roles("parent")
  @UseGuards(KidContextGuard)
  @ZodResponse(WordEntry)
  word(@Param("word") word: string) {
    return this.books.word(word);
  }

  @Get("books/:id/quiz")
  @Roles("parent")
  @UseGuards(KidContextGuard)
  @ZodResponse(QuizQuestionsPayload)
  quiz(@Param("id", new IdPipe()) id: number) {
    return this.books.quiz(id);
  }
}
