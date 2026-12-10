# Hafta 1–3 — lead'e aktarılacak notlar

Yazma sahipliği yalnız `apps/api` olduğu için bu notlar `docs/09-SORULAR.md` yerine burada tutulur.
Lead uygun maddeleri ortak soru dosyasına aktarabilir.

1. Kök `docker-compose.dev.yml` talebi kesin dizin sınırıyla çelişiyor. Çalışan dosya
   `apps/api/docker-compose.dev.yml` altında hazır; köke taşımayı lead yapmalı.
2. `AuthUser.name` zorunlu ancak `users` tablosunda ad yok. Rol profilleri auth'a birleştirilene kadar
   cevap `name = username` kullanır. `schoolId`, `avatarUrl` ve `SessionResponse.kids`
   opsiyonel alanları Hafta 1'de gönderilmez. Profil birleştirmesi için lead kararı gerekir.
3. Contracts ESM çıktısındaki uzantısız importlar Node.js'de doğrudan yüklenemiyor.
   API build'i contracts paketini Webpack ile kendi çıktısına dahil eder; testler kaynak
   paketi kullanır. Ortak paket çıktısının Node uyumluluğunu lead düzeltmeli.
4. Contracts'ta ayrıca adlandırılmayan yanıtlar ortak şemalardan türetildi:
   admin create/update/publish için `Id.transform` → `{ id }`, log open için aynı yöntemle
   `{ logId }`, sayfalar için `BookPage.array().transform` → `{ pages }`, okuma tamamlama
   için `QuizAttemptResult.pick` → `{ pointsEarned, coinsEarned, newBadges }`.
   Admin draft sıfır sayfa ve null kapak içerebildiği için create/update cevabı `BookDetail`
   değildir. Named request/response ve OpenAPI eklemeleri lead tarafından değerlendirilmeli;
   uygulama bağımsız alan şeması kopyalamaz. Logout, PIN unlock, kid update ve log progress
   `204` boş gövde döner. `/health` için ortak named şema hâlâ bulunmuyor.
5. `users.status` için ortak `ActiveStatus` (`active|inactive`) kullanıldı. İlk migration
   donuk alanları korur; auth oturumları ve audit için belgelenen ek tabloları da kurar.
6. API'ye doğrudan runtime/test bağımlılıkları, medya için `@aws-sdk/client-s3` ve upload için
   `@fastify/multipart` eklendi. Kök lockfile sahiplik sınırı nedeniyle değiştirilmedi;
   lead ortak `pnpm install` ile lockfile'ı eşitlemeli. Bağımlılık kaynağı `apps/api/package.json`.
7. Uzak depo kullanıcı tarafından `https://github.com/ademtkn/li-nooks2.0` olarak belirtildi.
   Boş deponun ilk `main` yüklemesi kullanıcı tarafından ayrıca onaylandı; API işi kendi PR'ında kalır.
8. API Biome yapılandırması Nest parametre decorator sözdizimini etkinleştirir. Biome 1.x
   kullanılan kök CI, API denetimini `biome check --config-path=apps/api apps/api` ile
   çalıştırmalı veya kök parser ayarını lead güncellemelidir. API yapılandırması gerekli
   parser ayarını içerir; monorepo CI ve ortak lockfile güncellemesi lead kapsamındadır.
9. Sayısal `ClassRoom.teacherId` ile UUID `users.id` farklı kimlik alanlarıdır. FK,
   `classes.teacher_id` → `teacher_profiles.id` (serial) → `teacher_profiles.user_id` (UUID)
   olarak kuruldu. Parent/deputy profil tabloları bu dilimde zorunlu olmadığından eklenmedi.
10. H2–3 migration'ı yalnız yeni tablolar/indeksler/constraint'ler ekler; H1 tabloları korunur.
    Draft `cover_key=NULL`, `page_count=0` ile başlayabilir; published durumunda DB kapak ve
    pozitif sayfa sayısı zorunlu kılar. Servis ayrıca kapak dosyası, kesintisiz sayfalar ve
    referanslar üzerinde anlamsal yayın kontrolü yapar.
11. Donuk şemadaki `categories.icon_url`, `words.image_url/pronunciation_url` ve
    `videos.stream_url` isimleri korundu; uygulama bu alanlarda özel medya anahtarları saklar
    ve cevapta geçit URL'si imzalar. Lead, alan adlarının bu depolama anlamını ortak dokümana
    işleyebilir. Yerel/S3 geçit TTL'si en fazla 900 saniyedir; bucket public yapılmaz.
12. Multipart sayfa metadata'sı `BookPage` alanlarından türetilir. `metadata` JSON veya ayrı
    alanlar + zorunlu `image` + opsiyonel `audio` kullanılır. Admin SVG yükleyemez;
    güvenilir seed görselleri özel depoda üretilir. Seed parent modunda `SEED_KID_PIN`
    gerektirir; sentetik yerel dosyaları S3'e otomatik aktarmaz.
13. `job_outbox`, donuk public tablolara alan eklemeden transaction ile BullMQ teslimi
    arasındaki kaybı önlemek için eklenen dahili tablodur. `reading.reward` intent'i log,
    audit ve tamamlanma ile atomiktir; sabit job ID ile teslim edilir. Gerçek coin/ödül
    worker'ı Hafta 5'tedir, bu dilimde bakiye artışı yoktur. `book.tts` kuyruğa eklenir;
    gerçek TTS worker'ı Hafta 7'de uygulanacaktır.
14. `KidReadingStats.daily`, mevcut kümülatif logun UTC son etkinlik gününe göre hesaplanır.
    Donuk şema sayfa/oturum içi günlük olaylar içermediğinden çok güne yayılan tek oturumun
    dakikalarını günlere bölen ayrıntılı zaman çizelgesi sunmaz. Bunun için ileride ayrı
    event sözleşmesi gerekir; şimdiki tabloya ek alan konmadı.

## Hafta 4

- Reading/kids temeli korunur; quiz değerlendirme ve atomik coin/rozet ledger'ı eklendi.
  `reward_grants` ve quiz attempt replay alanları yalnız sunucu idempotency altyapısıdır.
- Admin mağaza named DTO henüz ortak pakette yok. Mevcut `StoreItem`, `ActiveStatus` ve
  `BookUpsertRequest.coverAssetKey` alan şemalarından türetilen zarf/upsert README'de tam
  belirtilmiştir; lead bu şekli contracts/OpenAPI'ye taşımalıdır. Contracts değiştirilmedi.
- Varsayılan sentetik ödül ve avatar fiyatları üretim ürün politikası onayı değildir.
- Web API modu yalnız mevcut parent+owned kid+PIN sözleşmesini kullanır. Canlı sınıf kodu
  / PIN'siz sınıf profili yetkilendirmesi için ortak endpoint/DTO kararı hâlâ lead'dedir.
