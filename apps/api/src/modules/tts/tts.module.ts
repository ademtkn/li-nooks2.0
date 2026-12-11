import { Module } from "@nestjs/common";
import { AuditModule } from "../audit/audit.module";
import { PollyStubProvider } from "./polly-stub.provider";
import { TtsService } from "./tts.service";
import { TtsWorker } from "./tts.worker";

@Module({
  imports: [AuditModule],
  providers: [PollyStubProvider, TtsService, TtsWorker],
  exports: [PollyStubProvider, TtsService],
})
export class TtsModule {}
