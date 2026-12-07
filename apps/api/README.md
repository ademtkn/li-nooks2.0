# @linooks/api — Hafta 1

NestJS 11 + Fastify, Drizzle/PostgreSQL 17, Redis/BullMQ, sözleşmeden Zod doğrulaması,
argon2id ve bearer JWT oturumları. Tüm proje değişiklikleri `apps/api` içindedir.

## Yerel başlangıç

Kök dizinde bağımlılıkları ve sözleşme paketini hazırlayın:

```sh
pnpm install
pnpm contracts:build
cp apps/api/.env.example apps/api/.env
```

`.env` içinde `POSTGRES_PASSWORD` ve `DATABASE_URL` parolasını aynı değerle doldurun.
`JWT_SECRET` ve `JWT_REFRESH_SECRET` için birbirinden farklı, en az 64 karakterlik rastgele
anahtarlar kullanın. Yer tutucularla API başlamaz. Anahtar üretimi:

```sh
node -e 'console.log(require("node:crypto").randomBytes(48).toString("hex"))'
```

Kök dizinden servisleri ve migration'ı başlatın:

```sh
docker compose --env-file apps/api/.env -f apps/api/docker-compose.dev.yml up -d --wait
pnpm --filter @linooks/api db:migrate
pnpm --filter @linooks/api start:dev
```

PostgreSQL `127.0.0.1:55432`, Redis `127.0.0.1:56379`, API varsayılan `3001` portundadır.
Compose dosyası yalnız API dizini sahipliği nedeniyle burada bulunur. `down` veriyi korur;
volume silmek yerel veriyi kalıcı olarak kaldırır.

## Sentetik hesap ve curl kontrolü

API çalışırken ikinci terminalde parolayı terminale yazdırmadan alın ve kontrolleri çalıştırın:

```sh
read -s 'SEED_PASSWORD?Sentetik hesap parolası (8–128 karakter): '
export SEED_PASSWORD
pnpm --filter @linooks/api db:seed
pnpm --filter @linooks/api auth:smoke
unset SEED_PASSWORD
```

Seed yalnız `synthetic-parent` / `synthetic@example.invalid` hesabını oluşturur veya günceller.
Gerçek kullanıcı verisi kullanmaz; `NODE_ENV=production` altında çalışmaz. Varsayılan rol
`parent`; gerektiğinde `SEED_ROLE=teacher|deputy|admin` ile sentetik hesabın rolü değiştirilebilir.
Smoke script gerçek `curl` çağrıları yapar, her cevabı contracts ile doğrular ve tokenları
çıktıya yazmaz: login → me → refresh → eski refresh reddi → logout → iki tokenın iptali.

## Uçlar

| Uç | İstek | Başarı |
| --- | --- | --- |
| `POST /api/v1/auth/login` | `LoginRequest` | `200 LoginResponse` |
| `POST /api/v1/auth/refresh` | `RefreshRequest` | `200 LoginResponse` |
| `POST /api/v1/auth/logout` | Bearer access token | `204`, boş gövde |
| `GET /api/v1/auth/me` | Bearer access token | `200 SessionResponse` |
| `GET /api/v1/health` | — | `200 { "status": "ok" }` |

Access JWT varsayılan 15 dakika, refresh JWT 30 gündür; ayrı anahtar, HS256,
issuer/audience ve token türü denetlenir. Veritabanında refresh tokenın SHA-256 özeti saklanır.
Refresh transaction içinde satır kilidiyle döner; aynı tokenı eşzamanlı kullanmada tek istek kazanır.
Logout yalnız ilgili cihaz oturumunu iptal eder; o oturumun access ve refresh tokenları reddedilir.
Kullanıcı pasifleştirildiğinde erişim kapanır; yetki kontrolü güncel DB rolünü kullanır.

Tüm uçlar varsayılan olarak korumalıdır; `@Public()` açık uçları belirtir. `@Roles(...)`
parent/teacher/deputy/admin izinlerini açıkça tanımlar. Yeni modüller bu guard temelini kullanmalıdır.
Tüm hata yanıtları `ApiError` biçimindedir; parser/404/rate-limit hataları da buna dahildir.
Auth değişiklikleri audit ile aynı transaction'dadır; şifreler ve tokenlar audit'e yazılmaz.
Redis istek sınırı auth için 10/dakika, diğer uçlarda 120/dakikadır; `.env` ile ayarlanabilir.
BullMQ `maintenance` kuyruğu hazırdır; domain işleri sonraki haftalarda eklenir.

## Kontroller ve migration

```sh
pnpm --filter @linooks/api exec biome check --config-path=. .
pnpm --filter @linooks/api typecheck
pnpm --filter @linooks/api build
pnpm --filter @linooks/api test
pnpm --filter @linooks/api test:integration
```

Entegrasyon testleri migration uygulanmış yerel DB/Redis gerektirir; yalnız kendi sentetik
kayıtlarını ve belirli Redis anahtarlarını temizler. Testler gerçek çocuk verisi içermez.
Şema değişikliğinde API dizinindeki `db:generate` komutu SQL ve Drizzle metadata üretir;
şema ve sözleşme değişiklikleri lead onayına tabidir. `db:migrate` tekrar çalıştırılabilir.

Contracts paketine Node uyumluluğu için API build'inde bundle uygulanır; paket kaynakları
değiştirilmez. Bekleyen sözleşme ve sahiplik kararları [LEAD-NOTES.md](./LEAD-NOTES.md) içindedir.
