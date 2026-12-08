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
