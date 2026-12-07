import { Inject, Injectable, type OnModuleDestroy, type OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  readonly client: ReturnType<typeof postgres>;
  readonly db;

  constructor(@Inject(ConfigService) config: ConfigService) {
    this.client = postgres(config.getOrThrow<string>("DATABASE_URL"), {
      max: 10,
      connection: { timezone: "UTC" },
    });
    this.db = drizzle(this.client, { schema });
  }

  async onModuleInit(): Promise<void> {
    await this.client`select 1`;
  }

  async onModuleDestroy(): Promise<void> {
    await this.client.end({ timeout: 5 });
  }
}
