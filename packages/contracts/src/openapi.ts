/**
 * OpenAPI üretici: `pnpm contracts:openapi`
 * Çıktı: `packages/contracts/openapi.json` (git'e girmez, CI'da üretilir).
 * Amaç: API ekibinin uygulaması gereken uçları tek yerden görmesi.
 */
import { writeFileSync } from "node:fs";
import {
  OpenAPIRegistry,
  OpenApiGeneratorV31,
  extendZodWithOpenApi,
} from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import * as c from "./index";

extendZodWithOpenApi(z);

const registry = new OpenAPIRegistry();

registry.registerPath({
  method: "post",
  path: "/auth/login",
  summary: "Veli/öğretmen/kurum girişi",
  request: { body: { content: { "application/json": { schema: c.LoginRequest } } } },
  responses: {
    200: { description: "Başarılı", content: { "application/json": { schema: c.LoginResponse } } },
    401: { description: "Hatalı kimlik", content: { "application/json": { schema: c.ApiError } } },
  },
});

registry.registerPath({
  method: "post",
  path: "/auth/register",
  summary: "E-posta ile hesap oluştur (Free plan)",
  request: { body: { content: { "application/json": { schema: c.EmailRegisterRequest } } } },
  responses: {
    201: { description: "Başarılı", content: { "application/json": { schema: c.LoginResponse } } },
    409: {
      description: "E-posta kayıtlı",
      content: { "application/json": { schema: c.ApiError } },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/auth/oauth/{provider}",
  summary: "Google/Apple ile giriş veya kayıt",
  request: {
    params: z.object({ provider: c.OAuthProvider }),
    body: { content: { "application/json": { schema: c.OAuthLoginRequest } } },
  },
  responses: {
    200: { description: "Başarılı", content: { "application/json": { schema: c.LoginResponse } } },
    401: { description: "Geçersiz token", content: { "application/json": { schema: c.ApiError } } },
  },
});

registry.registerPath({
  method: "get",
  path: "/subscriptions/upgrade-options",
  summary: "Free → Premium yükseltme verisi",
  responses: {
    200: {
      description: "Planlar",
      content: { "application/json": { schema: c.UpgradeOptions } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/books",
  summary: "Kitap listesi (filtreli, sayfalı)",
  request: { query: c.BookListQuery },
  responses: {
    200: {
      description: "Kitap listesi",
      content: { "application/json": { schema: c.listResponse(c.BookSummary) } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/books/{id}",
  summary: "Kitap detayı",
  request: { params: z.object({ id: z.coerce.number() }) },
  responses: {
    200: { description: "Detay", content: { "application/json": { schema: c.BookDetail } } },
    404: { description: "Bulunamadı", content: { "application/json": { schema: c.ApiError } } },
  },
});

registry.registerPath({
  method: "get",
  path: "/books/{id}/pages",
  summary: "Okuyucu sayfaları (imzalı URL'ler)",
  request: { params: z.object({ id: z.coerce.number() }) },
  responses: {
    200: {
      description: "Sayfalar",
      content: { "application/json": { schema: z.object({ pages: z.array(c.BookPage) }) } },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/logs/open",
  summary: "Okuma oturumu aç",
  request: { body: { content: { "application/json": { schema: c.OpenLogRequest } } } },
  responses: {
    201: {
      description: "Günlük id",
      content: { "application/json": { schema: z.object({ logId: c.Id }) } },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/quiz-attempts",
  summary: "Quiz cevaplarını gönder ve değerlendir",
  request: { body: { content: { "application/json": { schema: c.SubmitQuizAttemptRequest } } } },
  responses: {
    200: {
      description: "Sonuç + ödüller",
      content: { "application/json": { schema: c.QuizAttemptResult } },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/store/purchase",
  summary: "Coin ile mağaza ürünü satın al",
  request: { body: { content: { "application/json": { schema: c.PurchaseRequest } } } },
  responses: {
    200: { description: "Sonuç", content: { "application/json": { schema: c.PurchaseResult } } },
    402: {
      description: "Yetersiz bakiye",
      content: { "application/json": { schema: c.ApiError } },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/subscriptions/checkout",
  summary: "Web ödeme oturumu başlat",
  request: {
    body: { content: { "application/json": { schema: c.CreateSubscriptionRequest } } },
  },
  responses: {
    200: {
      description: "Yönlendirme",
      content: { "application/json": { schema: c.CheckoutSession } },
    },
  },
});

const generator = new OpenApiGeneratorV31(registry.definitions);
const document = generator.generateDocument({
  openapi: "3.1.0",
  info: {
    title: "Li-Nooks API",
    version: "0.1.0",
    description: "Li-Nooks 2.0 — tek gerçek kaynak: packages/contracts",
  },
  servers: [{ url: "https://api.li-nooks.com/v1" }],
});
writeFileSync("openapi.json", JSON.stringify(document, null, 2));
console.log("openapi.json üretildi:", Object.keys(document.paths ?? {}).length, "uç nokta");
