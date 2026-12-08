import {
  CompleteLogRequest,
  Id,
  KidReadingStats,
  OpenLogRequest,
  Pagination,
  ProgressRequest,
  ReadingLog,
  listResponse,
} from "@linooks/contracts";
import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import type { FastifyRequest } from "fastify";
import { IdPipe } from "../../common/validation/id.pipe";
import { ZodResponse } from "../../common/validation/zod-response.interceptor";
import { ZodValidationPipe } from "../../common/validation/zod-validation.pipe";
import type { KidRecord } from "../../database/schema";
import { CurrentSession, Roles } from "../auth/auth.decorators";
import type { AuthPrincipal } from "../auth/auth.service";
import { CurrentKid } from "../kids/kid-context.decorator";
import { KidContextGuard } from "../kids/kid-context.guard";
import { ReadingCompletionReward, ReadingService } from "./reading.service";

@Controller("logs")
@Roles("parent")
@UseGuards(KidContextGuard)
export class ReadingController {
  constructor(@Inject(ReadingService) private readonly reading: ReadingService) {}

  @Post("open")
  @Header("Cache-Control", "no-store")
  @ZodResponse(Id.transform((logId) => ({ logId })))
  open(
    @Body(new ZodValidationPipe(OpenLogRequest)) input: OpenLogRequest,
    @CurrentKid() kid: KidRecord,
    @CurrentSession() principal: AuthPrincipal,
    @Req() request: FastifyRequest,
  ) {
    return this.reading.open(input, kid, principal, request.ip);
  }

  @Patch(":id/progress")
  @HttpCode(HttpStatus.NO_CONTENT)
  @Header("Cache-Control", "no-store")
  progress(
    @Param("id", IdPipe) id: number,
    @Body(new ZodValidationPipe(ProgressRequest)) input: ProgressRequest,
    @CurrentKid() kid: KidRecord,
    @CurrentSession() principal: AuthPrincipal,
    @Req() request: FastifyRequest,
  ) {
    return this.reading.progress(id, input, kid, principal, request.ip);
  }

  @Post(":id/complete")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "no-store")
  @ZodResponse(ReadingCompletionReward)
  complete(
    @Param("id", IdPipe) id: number,
    @Body(new ZodValidationPipe(CompleteLogRequest)) input: CompleteLogRequest,
    @CurrentKid() kid: KidRecord,
    @CurrentSession() principal: AuthPrincipal,
    @Req() request: FastifyRequest,
  ) {
    return this.reading.complete(id, input, kid, principal, request.ip);
  }
}

@Controller("kids/:kidId")
@Roles("parent")
export class KidReadingController {
  constructor(@Inject(ReadingService) private readonly reading: ReadingService) {}

  @Get("logs")
  @Header("Cache-Control", "no-store")
  @ZodResponse(listResponse(ReadingLog))
  list(
    @Param("kidId", IdPipe) kidId: number,
    @Query(new ZodValidationPipe(Pagination)) page: Pagination,
    @CurrentSession() principal: AuthPrincipal,
  ) {
    return this.reading.list(kidId, page, principal);
  }

  @Get("stats")
  @Header("Cache-Control", "no-store")
  @ZodResponse(KidReadingStats)
  stats(@Param("kidId", IdPipe) kidId: number, @CurrentSession() principal: AuthPrincipal) {
    return this.reading.stats(kidId, principal);
  }
}
