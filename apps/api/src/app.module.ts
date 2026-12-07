import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";

/**
 * Kök modül. Her alan kendi modülünde (docs/04-GOREV-DAGILIMI.md):
 * auth, kids, schools, books, reading, quizzes, gamification,
 * assignments, messages, reports, subscriptions, admin, health.
 *
 * Modül yapısı (her biri):
 *   module.ts / controller.ts / service.ts / dto.ts / repo.ts
 * DTO'lar `@linooks/contracts` Zod şemalarından türetilir.
 */
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    // Hafta 1'den itibaren eklenir:
    // AuthModule, KidsModule, BooksModule, ReadingModule, QuizzesModule,
    // GamificationModule, SchoolsModule, AssignmentsModule, MessagesModule,
    // ReportsModule, SubscriptionsModule, AdminModule, HealthModule
  ],
})
export class AppModule {}
