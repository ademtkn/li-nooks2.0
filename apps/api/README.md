# @linooks/api

NestJS 11 + Fastify, Drizzle/PostgreSQL 17, Redis/BullMQ, sözleşmeden Zod doğrulaması,
argon2id ve bearer JWT oturumları. Tüm proje değişiklikleri `apps/api` içindedir.

## Yerel başlangıç

Kök dizinde bağımlılıkları ve sözleşme paketini hazırlayın:

```sh
pnpm install --frozen-lockfile
pnpm contracts:build
[ -f apps/api/.env ] || cp apps/api/.env.example apps/api/.env
```

`.env` içinde `POSTGRES_PASSWORD` ve `DATABASE_URL` parolasını aynı değerle doldurun.
`JWT_SECRET`, `JWT_REFRESH_SECRET` ve `MEDIA_SIGNING_SECRET` için birbirinden farklı,
en az 64 karakterlik rastgele anahtarlar kullanın. Yer tutucularla API başlamaz.
Her anahtarı ayrı üretin:

```sh
node -e 'console.log(require("node:crypto").randomBytes(48).toString("hex"))'
```

Kök dizinden PostgreSQL, Redis, migration ve derlenmiş API'yi tek komutla başlatın:

```sh
./apps/api/scripts/dev.sh
```

Kaynak izleyen host API tercih edilirse yalnız PostgreSQL ve Redis'i açın; aynı 3001
portunda hem konteyner API hem host API çalıştırmayın:

```sh
docker compose --env-file apps/api/.env -f apps/api/docker-compose.dev.yml up -d --wait postgres redis
pnpm --filter @linooks/api db:migrate
pnpm --filter @linooks/api start:dev
```

PostgreSQL `127.0.0.1:55432`, Redis `127.0.0.1:56379`, API varsayılan `3001` portundadır.
Compose dosyası yalnız API dizini sahipliği nedeniyle burada bulunur. `down` veriyi korur;
volume silmek yerel veriyi kalıcı olarak kaldırır.

## Sentetik hesap, kitaplar ve curl kontrolü

API çalışırken ikinci terminalde parolayı terminale yazdırmadan alın ve kontrolleri çalıştırın:

```sh
read -s 'SEED_PASSWORD?Sentetik hesap parolası (8–128 karakter): '
read -s 'SEED_KID_PIN?Sentetik çocuk PIN kodu (4 rakam): '
export SEED_PASSWORD SEED_KID_PIN
pnpm --filter @linooks/api db:seed
pnpm --filter @linooks/api auth:smoke
pnpm --filter @linooks/api content:smoke
unset SEED_PASSWORD SEED_KID_PIN
```

Bu komutlar zsh içindir. Seed, `synthetic-parent` / `synthetic@example.invalid` hesabını
oluşturur veya günceller. Varsayılan `parent` rolünde `SEED_KID_PIN` zorunludur: iki sentetik
çocuk, KY/RU/EN dillerinde dörder sayfalık kitaplar, boş bir draft ve ilişkili referanslar
hazırlanır. Şifre ve PIN argon2id olarak saklanır; terminal çıktısına yazılmaz.
Seed aynı kitap slug'larını ve sentetik referansları kullanacak şekilde tekrar çalıştırılabilir.

Güvenilir, sunucuda üretilen SVG'ler `apps/api/.runtime/media` altında özel dosyalardır;
seed yerel medya deposu içindir. S3 modunda bu dosyalar otomatik olarak bucket'a aktarılmaz.
Gerçek çocuk verisi kullanılmaz; seed `NODE_ENV=production` altında çalışmaz.
`SEED_ROLE=teacher|deputy|admin` yalnız sentetik hesabın rolünü değiştirir; bu roller için
çocuk/içerik seed'i çalışmaz. Hesabın rolünü değiştirmek yeni kullanıcı oluşturmaz.

`auth:smoke` gerçek `curl` çağrıları yapar, yanıtları contracts ile doğrular ve tokenları
yazdırmaz: login → me → refresh → eski refresh reddi → logout → iki tokenın iptali.
`content:smoke`, kitap filtreleri → PIN → detay/sayfalar → imzalı medya → okuma
tamamlama → geçmiş/istatistik → logout akışını aynı sentetik hesapla doğrular.

## Uçlar

Tüm yollar `/api/v1` öneki taşır. Aşağıdaki tablolarda yollar bu önek olmadan yazılmıştır.
`List<T>`, `listResponse(T)` ile doğrulanan `{ data, meta }` yanıtıdır.
`Çocuk bağlamı`, veli bearer oturumu + `X-Kid-Id` + o oturumda doğrulanmış PIN demektir.

| Uç | İstek | Başarı |
| --- | --- | --- |
| `POST /auth/login` | `LoginRequest` | `200 LoginResponse` |
| `POST /auth/refresh` | `RefreshRequest` | `200 LoginResponse` |
| `POST /auth/logout` | Bearer access token | `204`, boş gövde |
| `GET /auth/me` | Bearer access token | `200 SessionResponse` |
| `POST /auth/kid` | Veli + `KidPinRequest` | `204`, boş gövde |
| `GET /health` | Açık | `200 { "status": "ok" }` |

| Kitap ve keşif | Erişim / istek | Başarı |
| --- | --- | --- |
| `GET /books` | Veli/öğretmen/admin; `BookListQuery` | `List<BookSummary>` |
| `GET /books/:id` | Veli/öğretmen/admin | `BookDetail` |
| `GET /books/:id/pages` | Çocuk bağlamı | `{ pages: BookPage[] }` |
| `GET /books/:id/quiz` | Çocuk bağlamı | `QuizQuestionsPayload` |
| `GET /categories` | Açık; `Pagination` | `List<Category>` |
| `GET /levels` | Açık; `Pagination` | `List<Level>` |
| `GET /home` | Çocuk bağlamı | `HomePayload` |
| `GET /search?q=` | Açık; `BookListQuery`, boş olmayan `q` | `SearchResult` |
| `GET /videos` | Çocuk bağlamı; `Pagination` | `List<VideoItem>` |
| `GET /words/:word` | Çocuk bağlamı | `WordEntry` |

Kitap liste/detay/sayfa/quiz sorguları yalnız `published` içerikleri döndürür; draft ve
archived kitaplar bu uçlarda bulunamaz. Daha önce açılmış bir okuma logu, kitap sonradan
archived olsa da tamamlanabilir. Dil başlığı KY/RU/EN olarak çözümlenir; kullanıcı bağlamı olan uçlarda
başlık yoksa kullanıcının dili kullanılır. Kitap liste filtresi `language` query alanıdır.
Quiz yanıtında doğru cevap alanları ve özel medya anahtarları bulunmaz.

| Çocuk ve okuma | Erişim / istek | Başarı |
| --- | --- | --- |
| `GET /kids` | Veli; `Pagination` | `List<KidProfile>` |
| `POST /kids` | Veli; `CreateKidRequest` | `201 KidProfile` |
| `PATCH /kids/:id` | Sahibi veli; `UpdateKidRequest` | `204`, boş gövde |
| `POST /logs/open` | Çocuk bağlamı; `OpenLogRequest` | `201 { logId }` |
| `PATCH /logs/:id/progress` | Çocuk bağlamı; `ProgressRequest` | `204`, boş gövde |
| `POST /logs/:id/complete` | Çocuk bağlamı; `CompleteLogRequest` | `200 { pointsEarned, coinsEarned, newBadges }` |
| `GET /kids/:kidId/logs` | Sahibi veli; `Pagination` | `List<ReadingLog>` |
| `GET /kids/:kidId/stats` | Sahibi veli | `KidReadingStats` |

PIN doğrulamasının Redis kaydı veli + cihaz oturumu + çocuk ile sınırlıdır; ömrü access
tokenın kalan süresini ve 900 saniyeyi aşmaz. PIN değişikliği eski doğrulamayı geçersiz kılar.
Her çocuk bağlamı isteğinde sahiplik, aktiflik ve PIN kanıtı yeniden kontrol edilir.
`lastPage`, DB'deki `pages_read` üzerinden monoton ilerler; ayrı bir `last_page` kolonu yoktur.
Dinleme oturumu bütün sayfalarda ses gerektirir. Tamamlama satır kilidiyle tekrar güvenlidir;
günlük istatistikler logların son etkinlik gününe göre UTC'de gruplanır, sayfa bazlı gün geçmişi değildir.

| Admin kitap yönetimi | İstek | Başarı |
| --- | --- | --- |
| `POST /admin/books` | `BookUpsertRequest` | `201 { id }` |
| `PATCH /admin/books/:id` | Tam `BookUpsertRequest` | `200 { id }` |
| `POST /admin/books/:id/pages` | Aşağıdaki multipart biçimi | `201 BookPage` |
| `POST /admin/books/:id/publish` | `{ status }` | `200 { id }` |
| `GET /admin/books/:id/revisions` | `Pagination` | `List<BookRevision>` |
| `POST /admin/books/:id/pages/tts` | `{ language }` | `202 ExportJob`, durum `queued` |

Bu uçlar `admin` rolü gerektirir. Yeni kitap önce draft oluşturulur. Draft kapaksız ve sıfır
sayfalı olabilir; ilk sayfanın resmi kapak yoksa kapak olur. Medya sayfaları yalnız draft
kitapta değiştirilebilir. Yayınlama mevcut özel kapak dosyası, birden başlayan kesintisiz
sayfalar, doğru `pageCount` ve geçerli referanslar gerektirir. DB ayrıca published kitapta
`cover_key IS NOT NULL` ve `page_count > 0` koşullarını uygular. Kitap/sayfa yazmaları revision + audit
ile aynı transaction'dadır; revision snapshot'ları public cevapta gönderilmez.

### Paylaşılan şemadan türeyen küçük yanıtlar

Contracts değiştirilmez. Belgede ayrıca adlandırılmamış zarflar `Id.transform(...)` ile
`{ id }` / `{ logId }`, `BookPage.array().transform(...)` ile `{ pages }` olarak türetilir.
Tamamlama cevabı `QuizAttemptResult.pick({ pointsEarned: true, coinsEarned: true, newBadges: true })` kullanır.
Publish, TTS ve sayfa metadata doğrulaması da ortak şemaların `pick`/`omit`/`extend`
işlemlerinden türetilir; alan şemaları kopyalanmaz. Ortak adlandırılmış karşılıklar için
lead notları aşağıdaki bağlantıdadır.

### Multipart sayfa yükleme

Bir `image` dosyası zorunludur; `audio` dosyası isteğe bağlıdır. Görsel PNG/JPEG/WebP,
ses MP3 olmalıdır; bildirilen MIME ve dosya imzası eşleşmelidir. Dosya başına üst sınır
10 MiB'dir. Admin yüklemesinde SVG kabul edilmez; SVG yalnız güvenilir seed üretimi içindir.

Metadata iki yoldan biriyle gönderilir: JSON `metadata` alanı veya ayrı `position`, `text`,
`audioDurationMs`, `highlightMarks` alanları. İki biçim karıştırılamaz. `position` zorunludur;
diğer alanlar opsiyoneldir. `highlightMarks` JSON dizisidir. Ses yoksa ses süresi/vurgu
bilgisi gönderilemez; vurgu başlangıç/bitişleri ve ses süresi tutarlı olmalıdır.

```sh
curl -X POST "http://localhost:3001/api/v1/admin/books/$BOOK_ID/pages" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -F 'metadata={"position":1,"text":"A synthetic story."}' \
  -F "image=@$IMAGE_PATH;type=image/png"
```

### Özel medya geçidi

Public klasör veya kalıcı public bucket URL'si yoktur. DB özel nesne anahtarını saklar;
API, `GET /api/v1/media/:key?expires=...&signature=...` geçidine kısa ömürlü imzalı URL üretir.
Bu URL yalnız tek nesneye, son kullanma zamanına kadar erişim verir; geçitte ayrıca bearer
aranmaz. İmza ve zaman doğrulanmadan dosya okunmaz. Yerel ve S3 depoları aynı geçidi kullanır;
S3 modunda API özel bucket'tan okur. Yanıtlar `private, no-store` olarak döner.

| Ortam değişkeni | Davranış |
| --- | --- |
| `MEDIA_STORAGE` | `local` varsayılanı veya `s3` |
| `MEDIA_DIRECTORY` | Yerelde varsayılan `apps/api/.runtime/media`; seed için API dizini içinde kalmalı |
| `MEDIA_BASE_URL` | Dışarıdan erişilen özel geçit; varsayılan yerel `/api/v1/media`, üretimde HTTPS |
| `MEDIA_SIGNING_SECRET` | JWT anahtarlarından farklı, en az 64 karakter |
| `MEDIA_URL_TTL_SECONDS` | Varsayılan `300`; izin verilen aralık `1..900` saniye |
| `S3_BUCKET`, `S3_REGION` | `s3` seçildiğinde zorunlu; bucket özel kalır |
| AWS kimliği | S3 modunda AWS SDK kimlik zinciri; yerelde `.env` üzerinden yapılandırılabilir |

Medya sınırı 10 MiB'dir. Geçit görsel/MP3, özel MP4 ve güvenilir SVG nesnelerini tanır;
bu, admin sayfa yüklemesinin MP4/SVG kabul ettiği anlamına gelmez.
`CDN_DOMAIN` tek başına dosyaları public yapmaz; imzalı geçidin adresi `MEDIA_BASE_URL`'dir.

## Oturum, hata ve kuyruk davranışı

Access JWT varsayılan 15 dakika, refresh JWT 30 gündür; ayrı anahtar, HS256,
issuer/audience ve token türü denetlenir. Veritabanında refresh tokenın SHA-256 özeti saklanır.
Refresh transaction içinde satır kilidiyle döner; aynı tokenı eşzamanlı kullanmada tek istek kazanır.
Logout yalnız ilgili cihaz oturumunu iptal eder; o oturumun access ve refresh tokenları reddedilir.
Kullanıcı pasifleştirildiğinde erişim kapanır; yetki kontrolü güncel DB rolünü kullanır.

Tüm uçlar varsayılan olarak korumalıdır; `@Public()` açık uçları belirtir. `@Roles(...)`
parent/teacher/deputy/admin izinlerini açıkça tanımlar. Yeni modüller bu guard temelini kullanmalıdır.
Tüm hata yanıtları `ApiError` biçimindedir; parser/404/rate-limit hataları da buna dahildir.
Login/refresh/logout oturum değişiklikleri audit ile aynı transaction'dadır;
şifreler ve tokenlar audit'e yazılmaz. Redis istek sınırı login/refresh/çocuk PIN için 10/dakika,
diğer uçlarda 120/dakikadır; `.env` ile ayarlanabilir.

Okuma tamamlama transaction'ı log + audit + `job_outbox` içindeki `reading.reward` niyetini
birlikte kaydeder. Dispatcher kilitli kayıtları `SKIP LOCKED` ile alır ve BullMQ `maintenance`
kuyruğuna sabit `outbox-<id>` kimliğiyle gönderir. Redis erişilemezse niyet DB'de kalır ve
sonraki denemede yeniden gönderilir. İşin kuyruğa teslimi, ödülün işlendiği anlamına gelmez.
Hafta 4'te okuma/quiz ödülleri iş transaction'ı içinde uygulanır. `kids` satır kilidi,
`coin_transactions` ve `reward_grants` aynı transaction'dadır; cevap gerçek coin/rozet
sonucunu döndürür. Kuyruk yalnız bildirimi taşır (`credited: true`), ikinci kez bakiye
arttırmaz. Sıfır coin sonucu da ledger'a yazılır; ayar değişince retry yeniden coin vermez.
Önceden tamamlanmış, ödül ledger'ı bulunmayan eski loglar otomatik geriye dönük ödüllendirilmez.

TTS ucu draft kitabın dili ve bütün sayfa metinlerini doğrulayıp `book.tts` işini kuyruğa
koyar. Gerçek TTS üretimi ve sonuç işleyen worker Hafta 7 kapsamındadır; `queued` cevabı
sesin hazır olduğunu bildirmez.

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

Yeni içerik/çocuk/okuma migration'ı additive'dir; H1 kullanıcı/oturum/audit tablolarını
değiştirmez. `classes.teacher_id`, sözleşmedeki sayısal kimlikle uyumlu olarak
`teacher_profiles.id` alanına bağlanır; `teacher_profiles.user_id` ise UUID kullanıcı kimliğidir.
Kök lockfile API sahipliğinde değildir. Yeni bağımlılıkları ortak `pnpm install`/lockfile
akışına almak lead'in işidir; bu dizinin dışındaki dosyalar API ekibi tarafından değiştirilmez.

## Hafta 4 — bağlı okuyucu, quiz ve mağaza

- `POST /quiz-attempts` → **200 QuizAttemptResult**: doğru seçenek kümeleri sunucuda
  değerlendirilir. Eksik/yabancı/tekrarlı soru-seçenek reddedilir; istemci coin/puan
  alanları kabul edilmez. `is_correct`/`isCorrect` yalnız sunucu grafiğinde kalır.
- `GET /kids/:kidId/quiz-attempts` → sayfalı `ListResponse<QuizAttemptSummary>`;
  veli ilişkisi yeniden kontrol edilir.
- `Idempotency-Key` opsiyoneldir; aynı çocuk/anahtar + aynı normalize body aynı sonucu
  döndürür, farklı body **409** verir. Anahtar yoksa body fingerprint'i tekrar güvenliği
  sağlar. Yeni bir quiz denemesi yeni anahtar kullanır.
- İlk başarılı quiz için coin/puan bir kez verilir. Sonraki deneme puanı kaydedilir;
  daha sonra %100 olma gibi yeni bir rozet açılabilir, coin tekrar verilmez.
- Okuma tamamlama aynı log için tekrar güvenlidir; ilk sonucun coin ve rozetleri
  döner. Yeni okuma logu yeni bir okuma etkinliğidir. Varsayılan sentetik seed kuralları
  `reading_complete=2`, `quiz_pass=5`; gerçek kurallar `coin_settings` kaynağındadır.
  Bunlar üretim ödül/fiyat politikası onayı değildir.

Seed artık her dilde iki sorulu kitap quiz'i, üç demo rozet ve **3 ücretsiz + 13 ücretli**
özgün avatar hazırlar. Özgün PNG'ler `assets/avatars` kaynağından özel medya deposuna
kopyalanır; kalıcı public URL verilmez. Seed helper'ları aynı advisory lock altında
çalışır; tekrar veya eşzamanlı seed avatar/quiz/rozet çoğaltmaz. Mevcut fiyat/coin
ayarları tekrar seed ile değiştirilmez. `SEED_ADMIN_PASSWORD` verilirse ayrıca
`synthetic-admin` / `synthetic-admin@example.invalid` hesabı hazırlanır; veli hesabının
rolü değiştirilmez. Parola ve PIN terminalde/repoda paylaşılmaz.

| Mağaza ucu | Erişim ve cevap |
| --- | --- |
| `GET /store/items` | Çocuk bağlamı, aktif kayıtlar `ListResponse<StoreItem>` |
| `GET /admin/store-items` | Admin, `Pagination`, `ListResponse<AdminStoreItem>` |
| `POST /admin/store-items` | Admin, 201 `AdminStoreItem` |
| `PATCH /admin/store-items/:id` | Admin, tam upsert body, 200 `AdminStoreItem` |
| `DELETE /admin/store-items/:id` | Admin, 204; referansları koruyan tekrar güvenli arşiv |

Geçici admin zarfı `{ item: StoreItem, status: ActiveStatus, imageKey: string }`;
upsert `{ name, kind, price, status, imageKey }`. Tüm alanlar mevcut contracts şemalarından
`pick`/`extend` ile türetilir. `imageKey`, yalnız kayıtlı `avatars/free|paid/<dosya>.png`
seçimidir; API sunucunun bildiği özel nesne anahtarına çevirir. Arbitrary dosya yolu,
URL veya upload kabul edilmez. Bu tur yalnız avatar CRUD'u vardır; yeni mağaza türleri,
satın alma ve ücretli eşya kuşanma Hafta 5 kapsamıdır. Adlandırılmış admin sözleşmesi
lead tarafından ortak pakete taşınmalıdır.

Özel medya yanıtı yalnız imza/zaman doğrulamasından sonra `Cross-Origin-Resource-Policy:
cross-origin` taşır; bu, ayrı web/admin origin'lerinde görseli göstermek içindir. İmzasız,
kurcalanmış ve süresi dolmuş erişim reddedilir; CSP sandbox/nosniff/no-store korunur.
CORS, bağlı web için PATCH ve `Idempotency-Key` başlığını da kapsar.

`content:smoke` gerçek curl ile okuma → ödül/retry → quiz → aynı anahtarla retry →
DB kaynaklı profil coin toplamı → geçmiş/istatistik → logout doğrular. Tüm fixture'lar
sentetiktir. [Hafta 4 QA](qa/week4-report.md) son çalışma ve ekran kanıtlarını içerir.

## Hafta 5

`./apps/api/scripts/dev.sh` kökten tek komutla PostgreSQL 17, Redis ve API'yi başlatır;
committed migration'ları uygular, DB/Redis hazır olmadan sağlıklı sayılmaz. Ayrıntılar:
[Docker çalışma notu](qa/week5-runtime.md). Host araçları için `.env.example` içindeki
`127.0.0.1` adresleri, yalnız IPv4'e yayınlanan Docker portlarında IPv6 `localhost`
bağlantı zaman aşımını önler. Mevcut veri ve özel medya volume/bind üzerinde korunur.

| Uç | Davranış |
| --- | --- |
| `GET /auth/oauth/:provider/url`, `POST /auth/oauth/:provider` | Google tokeninfo / Apple RSA JWKS, issuer/audience/expiry/nonce denetimi, tek kullanımlık web state; yeni hesap parent/Free |
| `GET /plans`, `GET /subscriptions/me`, `GET /subscriptions/upgrade-options` | Gerçek DB planları; parent kişisel, deputy okul kapsamı; Free için `/me` 404 |
| `POST /subscriptions/checkout`, `POST /subscriptions/redeem` | Pending FinansLine stub intent veya sınırlı %100 grant kodu; atomik tekrar/limit koruması |
| `POST /webhooks/payment/:provider` | Yalnız açık geliştirme stub'ı; HMAC + zaman + olay tekrar kontrolü; en fazla 7 gün trial, ödeme tutarı 0 |
| `GET /classes`, `POST /reports`, `POST /reports/export`, `GET /reports/exports/:id` | Teacher/deputy yetkili gerçek sınıflar; DB raporu ve kalıcı BullMQ CSV işi; süreli imzalı indirme |
| `GET /admin/books/:id`, `GET /admin/books/:id/pages` | Admin için açıkça seçilen gerçek API kitabı ve imzalı sayfaları |
| `POST /admin/books/:id/pages/tts`, `GET /admin/books/:id/pages/tts/:jobId` | Kalıcı iş/outbox + ayrı BullMQ worker; queued/processing/ready/failed; sınırlı yeniden teslim |

OAuth sağlayıcı kayıtları henüz oluşturulmadı. Gerçek kimlikler ve kayıtlı callback adresleri
olmadan sağlayıcı girişi 503 verir; test token'ı kabul eden bir çalışma modu yoktur.
[OAuth ayarları ve üretim sınırları](qa/week5-oauth.md) kayıt adımlarını ve resmi kaynakları
içerir. Doğrulanmış e-posta mevcut bir hesaba otomatik bağlanmaz; rol yükseltilemez.
Free, pozitif fiyat isteyen mevcut Plan sözleşmesi gereği ücretli abonelik satırı olmamasıdır.

`PAYMENT_STUB_ENABLED` ve `TTS_STUB_ENABLED` varsayılan `false` ve production'da yasaktır.
Ödeme simülasyonu ayrı en az 64 karakter `PAYMENT_STUB_SECRET` ister; gerçek FinansLine
imzası/ödeme yapmaz. Polly stub konuşma yerine 1.071 saniyelik test tonu üretir; yüklenmiş
sesi değiştirmez. Admin bunu onaylamadan kuyruk açmaz. Hazır medya daima kısa ömürlüdür.

Seed, sentetik öğretmen/kurum/sınıf, 1 KGS demo planları, `W5DEMOFREE` geliştirme kodu ve
ayrı TTS taslağı ekler. Bunlar üretim fiyatı veya gerçek çocuk verisi değildir. Yardımcı
seed mevcut kurum/plan/medya değişikliklerini ve mevcut rol hesaplarının hash'lerini korur.

`pnpm --filter @linooks/api test:integration` her seferinde rastgele ayrı PostgreSQL DB'si
ve Redis queue namespace'i açar; yalnız kendi kaynaklarını temizler. PostgreSQL kullanıcısı
yerel test için `CREATE DATABASE` yetkili olmalıdır. Migration/test/sinyal temizliği sınırlı
bekleme süreleriyle çalışır; geliştirme DB'sini veya diğer Redis işleri silmez.

## Hafta 6 — gerçek OAuth yapılandırması ve B-01

**B-01 canlı kabulü açık.** Kullanıcı bu turda gerçek Google/Apple istemci kimlikleri sağlamadı.
Yerel sentetik testler, sağlayıcı izin ekranı veya canlı hesapla giriş kanıtı değildir. Eksik
sağlayıcı ayarı `503 ApiError` döndürür; kullanıcı adı/parola girişi ve API health ayrı çalışır.

| API ayarı | Gerçek kaynağı / sınırı |
| --- | --- |
| `GOOGLE_CLIENT_ID` | Google Cloud OAuth **Web application** istemci kimliği; API `aud` alanını bu tek kimlikle eşleştirir. |
| `APPLE_CLIENT_ID` | Apple Developer **Services ID**, Sign in with Apple açık bir primary App ID'ye bağlı olmalıdır. Bu web akışının audience'ıdır; native bundle ID veya IAP shared secret değildir. |
| `OAUTH_REDIRECT_URIS` | Sağlayıcı konsoluna da kaydedilen tam callback URL'leri. Protokol, host, port, path ve query birebir eşleşir. |

Google için consent/branding ve izin verilen kullanıcılar uygulamanın durumuna göre sağlayıcı
konsolunda tamamlanır. Geliştirme callback'i
`http://localhost:3000/oauth/callback?provider=google`; HTTPS karşılığı
`https://www.li-nooks.com/oauth/callback?provider=google` olur. Apple için domain ve
`https://www.li-nooks.com/api/oauth/apple/callback` return URL kaydedilir; canlı Apple
callback'inde localhost/IP kullanılmaz. `.kg` dağıtımı varsa kendi tam URL'leri ayrıca eklenir.
[Google kurulumu](https://developers.google.com/identity/openid-connect/openid-connect),
[Apple Services ID/domain kurulumu](https://developer.apple.com/help/account/capabilities/configure-sign-in-with-apple-for-the-web).

Mevcut akış Google'dan ID token, Apple'dan `code id_token` ister; API ID token'ı doğrular,
authorization code değişimi ve sağlayıcı refresh token saklama yapmaz. Bu yüzden kullanılmayan
`GOOGLE_CLIENT_SECRET`, Apple `.p8`/Team ID/Key ID değişkenleri eklenmedi. Bunları eklemek tek
başına code exchange uygulamaz. API'nin tek audience denetimi native Apple bundle ID token'ını
kendiliğinden kabul etmez; native sağlayıcı kurulumu ayrı kabul gerektirir.

Web takımıyla callback origin'i eşleştirilmelidir: `API_URL`, `OAUTH_WEB_ORIGIN`, yalnız sunucuda
tutulan ayrı `OAUTH_COOKIE_SECRET` ve `NEXT_PUBLIC_USE_API` web yapılandırmasıdır. API JWT,
medya veya web cookie sırları paylaşılmaz; gerçek değerler `.env.example`, PR, terminal çıktısı
ve ekran görüntülerine yazılmaz. Ayrıntılar [OAuth çalışma notunda](qa/week5-oauth.md).

Canlı B-01 kabulü için gerçek sağlayıcıyla izin ve iptal akışı, callback/state/nonce eşleşmesi,
yeni hesabın parent/Free olması, `/auth/me` ile yerel bearer ve logout sonrası iptal aynı
tarayıcı akışında doğrulanıp QA tarafından kaydedilmelidir. Bu kanıt alınmadan B-01 kapatılmaz.
Google tokeninfo üretim sınırı ve güvenilir proxy/IP kota sınırı önceki OAuth notunda açıktır;
bu tur bunları çözülmüş veya canlı dağıtım yapılmış gibi göstermez.

## API kalite komutları ve CI sınırı

```sh
pnpm --filter @linooks/api lint
pnpm --filter @linooks/api typecheck
pnpm --filter @linooks/api test
pnpm --filter @linooks/api build
```

API lint komutu Nest parameter decorator desteği olan kendi Biome yapılandırmasını kullanır.
Drizzle'ın ürettiği `drizzle/meta` ve kaydedilmiş QA JSON çıktıları formatter kapsamı dışındadır;
API kaynakları, testleri, scriptleri ve elle tutulan yapılandırmalar denetlenir. Repo kökündeki
workflow, lockfile ve diğer paketler API sahipliğinde değildir. Yerel başarı GitHub Actions
yeşil anlamına gelmez; güncel uzak CI engeli ve gereken lead değişiklikleri
[Hafta 6 CI notundadır](qa/week6-ci.md).

## Çocuk profil ve ödev okuma uçları

| Uç | Kapsam / cevap |
| --- | --- |
| `GET /kids/:kidId/badges` | Veli token'ı, eşleşen `X-Kid-Id` ve PIN kanıtı; sayfalı `ListResponse<BadgeAward>`, gerçek kazanımlar ve imzalı ikonlar |
| `GET /assignments` | Aynı çocuk bağlamı; sayfalı `ListResponse<Assignment>`, gerçek hedef ve aktif sınıf/okul üyeliği |

Ödev okuması class-code hint'ine dayanmaz. Sınıf atamasında aynı okul, doğrudan çocuk
atamasında atayan öğretmenin güncel sınıf üyeliği denetlenir. Yanıtın `kidIds` ve
`progress` alanları yalnız seçili çocuğu temsil eder; sınıf roster'ı veya kardeşlerin
sonuçları gönderilmez. Draft/archived kitaplar mevcut katalog politikasınca dönmez.
Boş `dueDate` **null** kalır; geçmiş tarihli, tamamlanmamış iş `overdue` olur.

Yeni migration `assignments` / `assignment_kids` tablolarını veri eklemeden oluşturur.
POST/edit ve teacher/deputy okuma bu turun kapsamı değildir; yetkisiz rol 403 alır.
Ödev yoksa gerçek boş liste döner. Mevcut okuma/quiz kayıtlarından hayalî atama veya
tamamlama durumu üretilmez.

Mağaza listesinde `equipped`, o çocuğun DB avatar referansına bağlıdır. `PATCH /kids/:id`
yalnız aktif ve ücretsiz avatarı seçebilir; fiyat/durum transaction içindeki satır kilidiyle
yeniden doğrulanır. Ücretli sahiplik/satın alma bu değişiklikte uygulanmadı ve 403 ile korunur.
