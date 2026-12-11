import { Module } from "@nestjs/common";
import { AuditModule } from "../audit/audit.module";
import { TtsModule } from "../tts/tts.module";
import { AdminBooksController } from "./admin-books.controller";
import { AdminBooksService } from "./admin-books.service";

@Module({
  imports: [AuditModule, TtsModule],
  controllers: [AdminBooksController],
  providers: [AdminBooksService],
})
export class AdminBooksModule {}
