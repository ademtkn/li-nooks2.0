import { Module } from "@nestjs/common";
import { AuditModule } from "../audit/audit.module";
import { KidsModule } from "../kids/kids.module";
import { MediaModule } from "../media/media.module";
import { AdminStoreController, StoreController } from "./store.controller";
import { StoreService } from "./store.service";

@Module({
  imports: [AuditModule, KidsModule, MediaModule],
  controllers: [AdminStoreController, StoreController],
  providers: [StoreService],
})
export class StoreModule {}
