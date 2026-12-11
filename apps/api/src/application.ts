import "reflect-metadata";
import { randomUUID } from "node:crypto";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import multipart from "@fastify/multipart";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { FastifyAdapter, type NestFastifyApplication } from "@nestjs/platform-fastify";
import { AppModule } from "./app.module";

export async function createApplication(
  options: { logger?: boolean } = {},
): Promise<NestFastifyApplication> {
  const logging = options.logger !== false;
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({
      bodyLimit: 16_384,
      trustProxy: false,
      genReqId: () => randomUUID(),
      logger: logging
        ? {
            redact: ["req.headers.authorization", "req.headers.cookie", "res.headers.set-cookie"],
            serializers: {
              req: (request: { id?: string; method?: string; url?: string }) => ({
                id: request.id,
                method: request.method,
                url: request.url?.split("?")[0],
              }),
            },
          }
        : false,
    }),
    { logger: logging ? undefined : false, abortOnError: false },
  );
  const config = app.get(ConfigService);
  const webDomains = (config.get<string>("WEB_DOMAINS") ?? "")
    .split(",")
    .map((domain) => domain.trim())
    .filter(Boolean);
  await app.register(helmet);
  await app.register(multipart, {
    limits: {
      fileSize: 10 * 1024 * 1024,
      files: 2,
      fields: 8,
      parts: 10,
      fieldSize: 64 * 1024,
      fieldNameSize: 100,
      headerPairs: 100,
    },
  });
  await app.register(cors, {
    methods: ["GET", "HEAD", "POST", "PATCH", "DELETE", "OPTIONS"],
    origin: [
      ...webDomains,
      config.get<string>("ADMIN_DOMAIN") ?? "https://admin.li-nooks.kg",
      "http://localhost:3000",
      "http://localhost:3002",
      "http://localhost:8081",
    ],
    allowedHeaders: [
      "Authorization",
      "Content-Type",
      "Accept-Language",
      "X-Kid-Id",
      "X-OAuth-State",
      "Idempotency-Key",
    ],
    exposedHeaders: ["X-Request-Id", "Retry-After"],
  });
  app
    .getHttpAdapter()
    .getInstance()
    .addHook("onSend", async (request, reply, payload) => {
      reply.header("x-request-id", request.id);
      reply.header("cache-control", "no-store");
      return payload;
    });
  app.setGlobalPrefix("api/v1");
  app.enableShutdownHooks();
  return app;
}
