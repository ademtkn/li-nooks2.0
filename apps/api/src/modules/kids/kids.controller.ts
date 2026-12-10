import {
  CreateKidRequest,
  KidPinRequest,
  KidProfile,
  Pagination,
  UpdateKidRequest,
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
} from "@nestjs/common";
import type { FastifyRequest } from "fastify";
import { IdPipe } from "../../common/validation/id.pipe";
import { ZodResponse } from "../../common/validation/zod-response.interceptor";
import { ZodValidationPipe } from "../../common/validation/zod-validation.pipe";
import { CurrentSession, Roles } from "../auth/auth.decorators";
import type { AuthPrincipal } from "../auth/auth.service";
import { KidPinService } from "./kid-pin.service";
import { KidsService } from "./kids.service";

@Controller("kids")
@Roles("parent")
export class KidsController {
  constructor(@Inject(KidsService) private readonly kids: KidsService) {}

  @Get()
  @Header("Cache-Control", "no-store")
  @ZodResponse(listResponse(KidProfile))
  list(
    @CurrentSession() principal: AuthPrincipal,
    @Query(new ZodValidationPipe(Pagination)) page: Pagination,
  ) {
    return this.kids.list(principal, page);
  }

  @Post()
  @Header("Cache-Control", "no-store")
  @ZodResponse(KidProfile)
  create(
    @Body(new ZodValidationPipe(CreateKidRequest)) input: CreateKidRequest,
    @CurrentSession() principal: AuthPrincipal,
    @Req() request: FastifyRequest,
  ) {
    return this.kids.create(input, principal, request.ip);
  }

  @Patch(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @Header("Cache-Control", "no-store")
  update(
    @Param("id", IdPipe) id: number,
    @Body(new ZodValidationPipe(UpdateKidRequest)) input: UpdateKidRequest,
    @CurrentSession() principal: AuthPrincipal,
    @Req() request: FastifyRequest,
  ) {
    return this.kids.update(id, input, principal, request.ip);
  }
}

@Controller("auth")
@Roles("parent")
export class KidAuthController {
  constructor(@Inject(KidPinService) private readonly pins: KidPinService) {}

  @Post("kid")
  @HttpCode(HttpStatus.NO_CONTENT)
  @Header("Cache-Control", "no-store")
  unlock(
    @Body(new ZodValidationPipe(KidPinRequest)) input: KidPinRequest,
    @CurrentSession() principal: AuthPrincipal,
    @Req() request: FastifyRequest,
  ) {
    return this.pins.unlock(input, principal, request.ip);
  }
}
