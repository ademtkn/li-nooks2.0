import { Module } from "@nestjs/common";
import { AuditModule } from "../audit/audit.module";
import { KidsModule } from "../kids/kids.module";
import { RewardsModule } from "../rewards/rewards.module";
import { KidReadingController, ReadingController } from "./reading.controller";
import { ReadingRepo } from "./reading.repo";
import { ReadingService } from "./reading.service";

@Module({
  imports: [KidsModule, AuditModule, RewardsModule],
  controllers: [ReadingController, KidReadingController],
  providers: [ReadingRepo, ReadingService],
  exports: [ReadingService],
})
export class ReadingModule {}
