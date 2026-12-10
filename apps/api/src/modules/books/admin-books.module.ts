import { Module } from "@nestjs/common";
import { AuditModule } from "../audit/audit.module";
import { AdminBooksController } from "./admin-books.controller";
import { AdminBooksService } from "./admin-books.service";

@Module({
  imports: [AuditModule],
  controllers: [AdminBooksController],
  providers: [AdminBooksService],
})
export class AdminBooksModule {}
