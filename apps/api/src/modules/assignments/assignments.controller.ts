import { Assignment, type Pagination, listResponse } from "@linooks/contracts";
import { Controller, Get, Header, Inject, Query, UseGuards } from "@nestjs/common";
import { PaginationPipe } from "../../common/validation/contract-query.pipe";
import { ZodResponse } from "../../common/validation/zod-response.interceptor";
import type { KidRecord } from "../../database/schema";
import { Roles } from "../auth/auth.decorators";
import { CurrentKid } from "../kids/kid-context.decorator";
import { KidContextGuard } from "../kids/kid-context.guard";
import { AssignmentsService } from "./assignments.service";

@Controller("assignments")
@Roles("parent")
@UseGuards(KidContextGuard)
export class AssignmentsController {
  constructor(@Inject(AssignmentsService) private readonly assignments: AssignmentsService) {}
  @Get()
  @Header("Cache-Control", "no-store")
  @ZodResponse(listResponse(Assignment))
  list(@Query(new PaginationPipe()) page: Pagination, @CurrentKid() kid: KidRecord) {
    return this.assignments.list(page, kid);
  }
}
