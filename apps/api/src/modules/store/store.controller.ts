import { Pagination, StoreItem, listResponse } from "@linooks/contracts";
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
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
import { AdminStoreItem, StoreUpsertRequest } from "./store.dto";
import { StoreService } from "./store.service";

@Controller("admin/store-items")
@Roles("admin")
export class AdminStoreController {
  constructor(@Inject(StoreService) private readonly store: StoreService) {}
  @Get()
  @ZodResponse(listResponse(AdminStoreItem))
  list(@Query(new ZodValidationPipe(Pagination)) page: Pagination) {
    return this.store.list(page);
  }
  @Post()
  @ZodResponse(AdminStoreItem)
  create(
    @Body(new ZodValidationPipe(StoreUpsertRequest)) input: StoreUpsertRequest,
    @CurrentSession() principal: AuthPrincipal,
    @Req() request: FastifyRequest,
  ) {
    return this.store.save(input, principal.user.id, request.ip);
  }
  @Patch(":id")
  @ZodResponse(AdminStoreItem)
  update(
    @Param("id", IdPipe) id: number,
    @Body(new ZodValidationPipe(StoreUpsertRequest)) input: StoreUpsertRequest,
    @CurrentSession() principal: AuthPrincipal,
    @Req() request: FastifyRequest,
  ) {
    return this.store.save(input, principal.user.id, request.ip, id);
  }
  @Delete(":id")
  @HttpCode(204)
  archive(
    @Param("id", IdPipe) id: number,
    @CurrentSession() principal: AuthPrincipal,
    @Req() request: FastifyRequest,
  ) {
    return this.store.archive(id, principal.user.id, request.ip);
  }
}

@Controller("store/items")
@Roles("parent")
@UseGuards(KidContextGuard)
export class StoreController {
  constructor(@Inject(StoreService) private readonly store: StoreService) {}
  @Get()
  @ZodResponse(listResponse(StoreItem))
  list(@Query(new ZodValidationPipe(Pagination)) page: Pagination, @CurrentKid() kid: KidRecord) {
    return this.store.list(page, true, kid);
  }
}
