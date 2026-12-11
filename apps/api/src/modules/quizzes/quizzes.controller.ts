import {
  type Pagination,
  QuizAttemptResult,
  QuizAttemptSummary,
  SubmitQuizAttemptRequest,
  listResponse,
} from "@linooks/contracts";
import {
  Body,
  Controller,
  Get,
  Header,
  Headers,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import type { FastifyRequest } from "fastify";
import { PaginationPipe } from "../../common/validation/contract-query.pipe";
import { IdPipe } from "../../common/validation/id.pipe";
import { ZodResponse } from "../../common/validation/zod-response.interceptor";
import { ZodValidationPipe } from "../../common/validation/zod-validation.pipe";
import type { KidRecord } from "../../database/schema";
import { CurrentSession, Roles } from "../auth/auth.decorators";
import type { AuthPrincipal } from "../auth/auth.service";
import { CurrentKid } from "../kids/kid-context.decorator";
import { KidContextGuard } from "../kids/kid-context.guard";
import { QuizzesService } from "./quizzes.service";

@Controller("quiz-attempts")
@Roles("parent")
@UseGuards(KidContextGuard)
export class QuizzesController {
  constructor(@Inject(QuizzesService) private readonly quizzes: QuizzesService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "no-store")
  @ZodResponse(QuizAttemptResult)
  submit(
    @Body(new ZodValidationPipe(SubmitQuizAttemptRequest)) input: SubmitQuizAttemptRequest,
    @CurrentKid() kid: KidRecord,
    @CurrentSession() principal: AuthPrincipal,
    @Headers("idempotency-key") key: string | undefined,
    @Req() request: FastifyRequest,
  ) {
    return this.quizzes.submit(input, kid, principal, key, request.ip);
  }
}

@Controller("kids/:kidId/quiz-attempts")
@Roles("parent")
export class KidQuizzesController {
  constructor(@Inject(QuizzesService) private readonly quizzes: QuizzesService) {}

  @Get()
  @Header("Cache-Control", "no-store")
  @ZodResponse(listResponse(QuizAttemptSummary))
  list(
    @Param("kidId", IdPipe) kidId: number,
    @Query(new PaginationPipe()) page: Pagination,
    @CurrentSession() principal: AuthPrincipal,
  ) {
    return this.quizzes.list(kidId, page, principal);
  }
}
