import { resolve } from "node:path";
import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from "@nestjs/core";
import { ApiExceptionFilter } from "./common/filters/api-exception.filter";
import { RateLimitGuard } from "./common/guards/rate-limit.guard";
import { ZodResponseInterceptor } from "./common/validation/zod-response.interceptor";
import { validateEnvironment } from "./config/environment";
import { DatabaseModule } from "./database/database.module";
import { InfrastructureModule } from "./infrastructure/infrastructure.module";
import { JobsModule } from "./infrastructure/jobs.module";
import { AssignmentsModule } from "./modules/assignments/assignments.module";
import { AuthGuard } from "./modules/auth/auth.guard";
import { AuthModule } from "./modules/auth/auth.module";
import { RolesGuard } from "./modules/auth/roles.guard";
import { AdminBooksModule } from "./modules/books/admin-books.module";
import { BooksModule } from "./modules/books/books.module";
import { HealthController } from "./modules/health/health.controller";
import { KidsModule } from "./modules/kids/kids.module";
import { MediaModule } from "./modules/media/media.module";
import { QuizzesModule } from "./modules/quizzes/quizzes.module";
import { ReadingModule } from "./modules/reading/reading.module";
import { ReportsModule } from "./modules/reports/reports.module";
import { StoreModule } from "./modules/store/store.module";
import { SubscriptionsModule } from "./modules/subscriptions/subscriptions.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: resolve(__dirname, "../.env"),
      validate: validateEnvironment,
    }),
    DatabaseModule,
    InfrastructureModule,
    AuthModule,
    MediaModule,
    KidsModule,
    BooksModule,
    AdminBooksModule,
    ReadingModule,
    StoreModule,
    ReportsModule,
    SubscriptionsModule,
    QuizzesModule,
    JobsModule,
    AssignmentsModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_FILTER, useClass: ApiExceptionFilter },
    { provide: APP_INTERCEPTOR, useClass: ZodResponseInterceptor },
    { provide: APP_GUARD, useClass: RateLimitGuard },
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
