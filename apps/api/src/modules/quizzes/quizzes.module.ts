import { Module } from "@nestjs/common";
import { AuditModule } from "../audit/audit.module";
import { KidsModule } from "../kids/kids.module";
import { RewardsModule } from "../rewards/rewards.module";
import { KidQuizzesController, QuizzesController } from "./quizzes.controller";
import { QuizzesRepo } from "./quizzes.repo";
import { QuizzesService } from "./quizzes.service";

@Module({
  imports: [AuditModule, KidsModule, RewardsModule],
  controllers: [QuizzesController, KidQuizzesController],
  providers: [QuizzesRepo, QuizzesService],
  exports: [QuizzesService],
})
export class QuizzesModule {}
