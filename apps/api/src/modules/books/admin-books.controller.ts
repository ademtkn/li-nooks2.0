import {
  BookPage,
  BookRevision,
  BookUpsertRequest,
  ExportJob,
  Id,
  Pagination,
  Uuid,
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
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
} from "@nestjs/common";
import type { FastifyRequest } from "fastify";
import { ZodResponse } from "../../common/validation/zod-response.interceptor";
import { ZodValidationPipe } from "../../common/validation/zod-validation.pipe";
import { CurrentSession, Roles } from "../auth/auth.decorators";
import type { AuthPrincipal } from "../auth/auth.service";
import { TtsService } from "../tts/tts.service";
import {
  AdminBookMetadata,
  AdminBookResult,
  PublishBookRequest,
  TtsRequest,
} from "./admin-books.dto";
import { AdminBooksService } from "./admin-books.service";
import { readPageUpload } from "./admin-books.upload";

@Roles("admin")
@Controller("admin/books")
export class AdminBooksController {
  constructor(
    @Inject(AdminBooksService) private readonly books: AdminBooksService,
    @Inject(TtsService) private readonly ttsService: TtsService,
  ) {}

  @Get(":id")
  @Header("Cache-Control", "no-store")
  @ZodResponse(AdminBookMetadata)
  metadata(
    @Param("id", new ParseIntPipe(), new ZodValidationPipe(Id.max(2_147_483_647))) id: number,
  ) {
    return this.books.metadata(id);
  }

  @Get(":id/pages")
  @Header("Cache-Control", "no-store")
  @ZodResponse(BookPage.array().transform((pages) => ({ pages })))
  pages(@Param("id", new ParseIntPipe(), new ZodValidationPipe(Id.max(2_147_483_647))) id: number) {
    return this.books.pages(id);
  }

  @Get(":id/pages/tts/:jobId")
  @Header("Cache-Control", "no-store")
  @ZodResponse(ExportJob)
  ttsStatus(
    @Param("id", new ParseIntPipe(), new ZodValidationPipe(Id.max(2_147_483_647))) id: number,
    @Param("jobId", new ZodValidationPipe(Uuid)) jobId: string,
  ) {
    return this.ttsService.status(id, jobId);
  }

  @Post()
  @Header("Cache-Control", "no-store")
  @ZodResponse(AdminBookResult)
  create(
    @Body(new ZodValidationPipe(BookUpsertRequest)) input: BookUpsertRequest,
    @CurrentSession() principal: AuthPrincipal,
    @Req() request: FastifyRequest,
  ) {
    return this.books.create(input, { actorId: principal.user.id, ip: request.ip });
  }

  @Patch(":id")
  @Header("Cache-Control", "no-store")
  @ZodResponse(AdminBookResult)
  update(
    @Param("id", new ParseIntPipe(), new ZodValidationPipe(Id.max(2_147_483_647))) id: number,
    @Body(new ZodValidationPipe(BookUpsertRequest)) input: BookUpsertRequest,
    @CurrentSession() principal: AuthPrincipal,
    @Req() request: FastifyRequest,
  ) {
    return this.books.update(id, input, { actorId: principal.user.id, ip: request.ip });
  }

  @Post(":id/pages")
  @Header("Cache-Control", "no-store")
  @ZodResponse(BookPage)
  async upload(
    @Param("id", new ParseIntPipe(), new ZodValidationPipe(Id.max(2_147_483_647))) id: number,
    @CurrentSession() principal: AuthPrincipal,
    @Req() request: FastifyRequest,
  ) {
    return this.books.uploadPage(id, await readPageUpload(request), {
      actorId: principal.user.id,
      ip: request.ip,
    });
  }

  @Post(":id/pages/tts")
  @Header("Cache-Control", "no-store")
  @HttpCode(HttpStatus.ACCEPTED)
  @ZodResponse(ExportJob)
  tts(
    @Param("id", new ParseIntPipe(), new ZodValidationPipe(Id.max(2_147_483_647))) id: number,
    @Body(new ZodValidationPipe(TtsRequest)) input: TtsRequest,
    @CurrentSession() principal: AuthPrincipal,
    @Req() request: FastifyRequest,
  ) {
    return this.books.enqueueTts(id, input, { actorId: principal.user.id, ip: request.ip });
  }

  @Post(":id/publish")
  @Header("Cache-Control", "no-store")
  @HttpCode(HttpStatus.OK)
  @ZodResponse(AdminBookResult)
  publish(
    @Param("id", new ParseIntPipe(), new ZodValidationPipe(Id.max(2_147_483_647))) id: number,
    @Body(new ZodValidationPipe(PublishBookRequest)) input: PublishBookRequest,
    @CurrentSession() principal: AuthPrincipal,
    @Req() request: FastifyRequest,
  ) {
    return this.books.publish(id, input.status, { actorId: principal.user.id, ip: request.ip });
  }

  @Get(":id/revisions")
  @Header("Cache-Control", "no-store")
  @ZodResponse(listResponse(BookRevision))
  revisions(
    @Param("id", new ParseIntPipe(), new ZodValidationPipe(Id.max(2_147_483_647))) id: number,
    @Query(new ZodValidationPipe(Pagination)) pagination: Pagination,
  ) {
    return this.books.revisions(id, pagination);
  }
}
