# @linooks/api — NestJS API (Sahip: Codex)

## Kurallar (başlamadan oku)
- Sözleşme: `docs/02-API-SOZLESMESI.md` (DONUK) + `packages/contracts` (Zod).
- Şema: `docs/03-VERI-MODELI.md`. Migration'lar: `drizzle/` → `pnpm db:generate && pnpm db:migrate`.
- Bu dizin yalnızca Codex tarafından düzenlenir; diğer AI'lar PR açar.

## Modül yapısı (her modülde aynı kalıp)

```
src/modules/books/
  books.module.ts
  books.controller.ts   # yalnız HTTP katmanı; doğrulama Zod şemalarıyla
  books.service.ts      # iş kuralları BURADA (asla istemcide değil)
  books.dto.ts          # Zod şema sarmalayıcıları (zodValidationPipe)
  books.repo.ts         # Drizzle sorguları
  books.service.spec.ts # birim testi
```

## Genel gereklilikler
1. Hata yanıtları her zaman `ApiError` formatında (`contracts/common.ts`).
2. Roller: `@Roles(...)` guard + sahiplik kontrolleri (öğretmen → kendi sınıfı vb.).
3. Çocuk bağlamı: `X-Kid-Id` başlığı; veli-kid ilişkisi doğrulanır.
4. Medya URL'leri imzalı (kısa ömürlü) döner — kalıcı public URL yok.
5. Coin bakiyesi: DB transaction + satır kilidi (çift harcama olmaz).
6. Tüm uçlarda rate limiting (özellikle auth, quiz, purchase).
7. Audit: yazma işlemleri `audit_logs`'a gider.

## Koş
```bash
cp .env.example .env   # yerel PostgreSQL/Redis başlat
pnpm --filter @linooks/api start:dev
```
