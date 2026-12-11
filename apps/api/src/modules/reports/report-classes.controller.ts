import { ClassRoom, type Pagination, listResponse } from "@linooks/contracts";
import { Controller, Get, Header, Inject, Query } from "@nestjs/common";
import { PaginationPipe } from "../../common/validation/contract-query.pipe";
import { ZodResponse } from "../../common/validation/zod-response.interceptor";
import { CurrentSession, Roles } from "../auth/auth.decorators";
import type { AuthPrincipal } from "../auth/auth.service";
import { ReportsRepo } from "./reports.repo";

/** Read-only class catalog used by the report selector; no demo identities cross this boundary. */
@Controller("classes")
@Roles("teacher", "deputy")
export class ReportClassesController {
  constructor(@Inject(ReportsRepo) private readonly reports: ReportsRepo) {}
  @Get()
  @Header("Cache-Control", "no-store")
  @ZodResponse(listResponse(ClassRoom))
  list(@Query(new PaginationPipe()) page: Pagination, @CurrentSession() principal: AuthPrincipal) {
    return this.reports.listClasses(principal, page);
  }
}
