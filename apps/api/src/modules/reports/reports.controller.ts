import { ExportJob, ReportRequest, ReportResult, Uuid } from "@linooks/contracts";
import { Body, Controller, Get, Header, HttpCode, Inject, Param, Post, Req } from "@nestjs/common";
import type { FastifyRequest } from "fastify";
import { ZodResponse } from "../../common/validation/zod-response.interceptor";
import { ZodValidationPipe } from "../../common/validation/zod-validation.pipe";
import { CurrentSession, Roles } from "../auth/auth.decorators";
import type { AuthPrincipal } from "../auth/auth.service";
import { ReportsExportsService } from "./reports-exports.service";
import { ReportsRepo } from "./reports.repo";

@Controller("reports")
@Roles("teacher", "deputy", "admin")
export class ReportsController {
  constructor(
    @Inject(ReportsRepo) private readonly reports: ReportsRepo,
    @Inject(ReportsExportsService) private readonly exports: ReportsExportsService,
  ) {}
  @Post()
  @Header("Cache-Control", "no-store")
  @HttpCode(200)
  @ZodResponse(ReportResult)
  report(
    @Body(new ZodValidationPipe(ReportRequest)) input: ReportRequest,
    @CurrentSession() principal: AuthPrincipal,
    @Req() request: FastifyRequest,
  ) {
    return this.reports.report(principal, input, request.ip);
  }

  @Post("export")
  @Header("Cache-Control", "no-store")
  @HttpCode(202)
  @ZodResponse(ExportJob)
  createExport(
    @Body(new ZodValidationPipe(ReportRequest)) input: ReportRequest,
    @CurrentSession() principal: AuthPrincipal,
    @Req() request: FastifyRequest,
  ) {
    return this.exports.create(principal, input, request.ip);
  }

  @Get("exports/:jobId")
  @Header("Cache-Control", "no-store")
  @ZodResponse(ExportJob)
  exportStatus(
    @Param("jobId", new ZodValidationPipe(Uuid)) jobId: string,
    @CurrentSession() principal: AuthPrincipal,
  ) {
    return this.exports.status(principal, jobId);
  }
}
