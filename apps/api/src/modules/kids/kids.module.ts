import { Module } from "@nestjs/common";
import { AuditModule } from "../audit/audit.module";
import { PasswordService } from "../auth/password.service";
import { KidBadgesController } from "./kid-badges.controller";
import { KidBadgesService } from "./kid-badges.service";
import { KidContextGuard } from "./kid-context.guard";
import { KidPinService } from "./kid-pin.service";
import { KidAuthController, KidsController } from "./kids.controller";
import { KidsRepo } from "./kids.repo";
import { KidsService } from "./kids.service";

@Module({
  imports: [AuditModule],
  controllers: [KidsController, KidAuthController, KidBadgesController],
  providers: [
    KidsRepo,
    KidsService,
    PasswordService,
    KidPinService,
    KidContextGuard,
    KidBadgesService,
  ],
  exports: [KidsService, KidContextGuard, KidPinService],
})
export class KidsModule {}
