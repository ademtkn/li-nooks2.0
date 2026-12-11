import { BadgeAward, type Pagination, listResponse } from "@linooks/contracts";
import { Controller, Get, Header, Inject, Param, Query, UseGuards } from "@nestjs/common";
import { PaginationPipe } from "../../common/validation/contract-query.pipe";
import { IdPipe } from "../../common/validation/id.pipe";
import { ZodResponse } from "../../common/validation/zod-response.interceptor";
import type { KidRecord } from "../../database/schema";
import { Roles } from "../auth/auth.decorators";
import { KidBadgesService } from "./kid-badges.service";
import { CurrentKid } from "./kid-context.decorator";
import { KidContextGuard } from "./kid-context.guard";

@Controller("kids/:kidId/badges")
@Roles("parent")
@UseGuards(KidContextGuard)
export class KidBadgesController {
  constructor(@Inject(KidBadgesService) private readonly badges: KidBadgesService) {}
  @Get()
  @Header("Cache-Control", "no-store")
  @ZodResponse(listResponse(BadgeAward))
  list(
    @Param("kidId", IdPipe) kidId: number,
    @Query(new PaginationPipe()) page: Pagination,
    @CurrentKid() kid: KidRecord,
  ) {
    return this.badges.list(kidId, page, kid);
  }
}
