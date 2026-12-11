import { Module } from "@nestjs/common";
import { AuditModule } from "../audit/audit.module";
import { ReportClassesController } from "./report-classes.controller";
import { ReportsExportsService } from "./reports-exports.service";
import { ReportsController } from "./reports.controller";
import { ReportsRepo } from "./reports.repo";

@Module({
  imports: [AuditModule],
  controllers: [ReportsController, ReportClassesController],
  providers: [ReportsRepo, ReportsExportsService],
  exports: [ReportsRepo, ReportsExportsService],
})
export class ReportsModule {}
