# @linooks/admin — Book Studio ve Yönetim (Sahip: Codex)

Tasarım ve kod sahipliği `docs/18` ile Codex'e devredildi. Grok'un Book Studio ses, quiz ve
yayın adımları korunarak geliştirilmiştir. Grok bundan sonra fonksiyonel/UI QA yürütür.

## Görev
Eski Directus'un yerine geçen, **kullanışlı** özel admin paneli.

## Ekranlar
| Rota | Ekran |
|---|---|
| `/login` | Admin girişi (2FA destekli) |
| `/` | Özet (AdminDashboardStats) |
| `/books` | Kütüphane: filtre (dil/seviye/durum) + arama + toplu işlem |
| `/books/new` | **Book Studio sihirbazı:** 1 Genel Bilgiler → 2 Sayfalar (sürükle-bırak) → 3 Ses (yükleme + TTS) → 4 Quiz (max 20 soru) → 5 Yayınla |
| `/books/[id]/edit` | Düzenleme + revizyon geçmişi |
| `/tools/languages` `/tools/levels` `/tools/categories` `/tools/authors` `/tools/publishers` `/tools/topics` | Araçlar |
| `/schools` `/schools/[id]` | Kurumlar + detay (sınıf/öğretmen/abonelik) |
| `/plans` `/coupons` `/coin-settings` `/app-versions` `/home-sections` | Gelir ve sistem araçları |
| `/wallet` | Gelir, abonelikler, faturalar |
| `/messages` | Toplu/bireysel mesaj gönderme |
| `/reports` | Admin raporları |

## Kurallar
- Sözleşme: `docs/02` (admin uçları) + `@linooks/contracts` (`admin.ts`).
- Yükleme akışları doğrudan S3'e imzalı URL ile gider; büyük dosyalar kuyruğa alınır.
- UI: shadcn/ui + `packages/ui` token'ları (maskot yalnızca hafif dokunuş).
- API hazır olana kadar `src/mocks/`.

## Tasarım v2

Navy kenar menüsü, sakin veri yüzeyleri, teal vurgu ve 16px köşeler `packages/ui` semantic
token'larıyla çalışır. Üst çubuktaki light/dark seçimi görünüm tercihini saklar. Mobil menü
native dialog kullanır; klavye odağı menüde kalır ve Escape ile kapanır. Tablolar küçük
ekranlarda klavye ile kaydırılabilir.

## Book Studio ve demo sınırı

Beş adım çalışır: genel bilgiler, sıralanabilir sayfalar, ses önizlemesi, sözleşmeyle doğrulanan
quiz ve yayın öncesi kontrol. Quiz en fazla 20 soru ve her soruda bir doğru cevap ister.
Kapak/sayfa eksikleri, geçersiz quiz veya bekleyen ses işlemi demo yayınını engeller.
Ses isteğe bağlıdır. TTS demosu konuşma üretmez; akışı denemek için kısa bir test tonu çalar.
Gerçek sağlayıcı bağlı değildir.

Son adım onayı yalnızca bu tarayıcıdaki demo kataloğu günceller. Taslak kaydı tarayıcıda tutulur;
planlı tarih bir nottur, otomatik yayın işi çalıştırmaz. Yükleme dosyaları sunucuya veya S3'e
gönderilmez. Ödeme, canlı yayın ve dış mesaj gönderimi yapılmaz. Kurum/araç/gelir/rapor
ekranlarındaki hazır listeler sentetik verilerdir; henüz bağlı olmayan işlemler ekranda belirtilir.

## Çalıştırma ve kontroller

```bash
pnpm --filter @linooks/admin dev
pnpm --filter @linooks/admin typecheck
pnpm --filter @linooks/admin test
pnpm --filter @linooks/admin build
pnpm --filter @linooks/admin start
```

Demo giriş: `admin` / `linooks-admin`, doğrulama kodu `246810`. Bu değerler gerçek erişim
anahtarı değildir; üretim kimlik doğrulaması ve API entegrasyonu ayrıca bağlanacaktır.

## Hafta 4: mağaza CRUD ve API modu

`/tools/store-items` 16 özgün avatarı (3 ücretsiz + 13 ücretli) gösterir. Ekle/düzenle, ad,
fiyat, tür ve durum doğrulaması, arama/durum/fiyat filtreleri, yerel görsel önizlemesi,
yükleniyor/boş/hata durumları vardır. Bu tur yalnız avatar türü desteklenir.
Arşivle işlemi DELETE üzerinden kaydı pasife alır; satın alma geçmişini silmez. Düzenle ile
tekrar aktifleştirilebilir. Yeni kayıtlar mevcut 16 onaylı avatar varlığından birini seçer.

- Varsayılan `NEXT_PUBLIC_USE_MOCKS=true`: sentetik CRUD bu tarayıcıda saklanır; API'ye yazılmaz.
  Depolama engelliyse mevcut oturum bellekte çalışır.
- `NEXT_PUBLIC_USE_MOCKS=false`: Next.js'i yeniden başlatın/derleyin. `NEXT_PUBLIC_API_URL`
  veya sunucuya özel `API_URL` API `/api/v1` kökünü gösterir. Mevcut mock OTP kapısı korunur;
  mağaza sayfasında ayrıca API'de **admin** rolündeki hesabı bağlayın.
- Aynı origin Next proxy uçları `/api/store-items` ve `/api/store-items/:id`, gerçek
  `/admin/store-items` GET/POST/PATCH/DELETE uçlarına gider. API'deki değişiklikler kalıcıdır;
  API hatasında yerel demo kaydıyla başarılı olmuş gibi gösterilmez.
- `/api/store-session` giriş/oturum/çıkış köprüsüdür. Access/refresh tokenlar yalnız HttpOnly,
  SameSite=Strict, `/api` kapsamlı çerezlerde tutulur; HTTPS'te Secure etkindir. Parolalar
  form gönderiminden sonra temizlenir. Store API işlemi öncesi oturum/rol denetlenir; gerekirse
  token yenilenir. Yazma işlemi ağ hatasında otomatik yeniden gönderilmez.
- Tek Next.js sürecinde aynı refresh token için eşzamanlı yenilemeler SHA-256 anahtarlı
  bir in-flight Promise üzerinde birleştirilir. Başarılı sonuç 2 saniye tutulur; en fazla
  256 giriş vardır ve ham token anahtar/log olarak kullanılmaz. Hatalı/geciken GET oturum
  yanıtları çerez silmez; açık çıkış veya yeni giriş çerezleri değiştirir. Birden fazla
  sunucu örneği için dağıtık yenileme koordinasyonu ayrıca gerekir; bu yerel koruma
  çoklu-instance auth garantisi değildir.
- API modu liste görsellerinde sunucudan gelen kısa ömürlü imzalı URL'leri kullanır. Formdaki
  onaylı dosya seçimi yalnız yerel önizlemedir; kalıcı public medya URL'si üretilmez.
- Donuk 0.4 sözleşmesinde admin mağaza zarfı/upsert için ayrı adlandırılmış şema yoktur.
  Geçici adaptör `{item: StoreItem, status: ActiveStatus, imageKey: string}` şeklindedir;
  alanlar `StoreItem`, `ActiveStatus`, `BookUpsertRequest.coverAssetKey` kaynaklarından türetilir.
  Public sözleşmeye bu admin tiplerini ekleme lead kapsamındadır.

Kütüphane ve Book Studio aynı `LibraryProvider` kataloğunu kullanır. Yeni regresyonlar Studio
kaydı → listede filtreleme → depodan yeniden yükleme → Studio'yu yeniden açma ile durum
ve silme senaryolarını doğrular. Beş adımlı Book Studio davranışı değiştirilmemiştir.

## Hafta 5: API ses işleri ve Polly stub

`NEXT_PUBLIC_USE_MOCKS=false` ile Book Studio'nun Ses adımında ayrı bir **API test tonu**
kartı açılır. Mevcut mock OTP kapısı ve yerel beş adımlı editör korunur. Kart, mağaza ile
aynı HttpOnly admin oturum köprüsünü kullanır; gerekirse gerçek API admin hesabı bağlanır.
Yerel katalog kimliği otomatik eşleştirilmez: API kitap kimliği açıkça seçilir, sunucudan
gelen gerçek başlık, dil, taslak durumu ve sayfalar gösterilir.

- Sunucuda `TTS_STUB_ENABLED=true` gerekir; `NODE_ENV=production` olduğunda stub kapalıdır.
- Onay kutusuyla başlatılan iş gerçek `book-tts` BullMQ kuyruğuna ve API veritabanına
  kaydedilir. Kuyrukta → işleniyor → hazır/başarısız durumları API'den izlenir. Ağ hatası
  başarılı yerel sonuçla gizlenmez; yeniden durum sorgulanabilir.
- Polly veya başka bir ses sağlayıcısı çağrılmaz. Eksik sayfa seslerine yaklaşık bir
  saniyelik sentetik 440 Hz test tonu eklenir; anlatım veya kelime vurgusu üretilmez.
  Daha önce yüklenmiş sesler ve süreleri korunur. Kuyruktaki metin/sayfa/ses değişirse iş
  eski içerikle devam etmez. Başarısız işin yarım sesleri kalıcılaştırılmaz.
- Next proxy `GET /api/studio/books/:id`, `GET /api/studio/books/:id/pages`,
  `POST /api/studio/books/:id/tts` ve `GET /api/studio/books/:id/tts/:jobId` üzerinden
  admin kitap/tts uçlarına gider. API sesleri kısa ömürlü imzalı URL'lerle çalar.
- Alt bölümdeki yükleme, demo TTS ve yerel yayın kontrolleri hâlâ tarayıcı önizlemesidir;
  bu tur kitap meta verisi veya dosya yüklemesi API'ye otomatik gönderilmez.
