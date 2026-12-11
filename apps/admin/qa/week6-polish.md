# Hafta 6 — Admin TTS ve mağaza rötuşu

Tarih: 2026-12-12 (Asia/Bishkek). Durum: taslak PR; güncel tarayıcı ve API çalışma zamanı kanıtı bekleniyor.

## Davranış

- API sayfa sesleri `preload="metadata"` ile süre bilgisini yükler; API'nin bildirdiği gerçek süre ayrıca gösterilir. Ses yükleme hatasında imzalı bağlantılar yenilenebilir.
- Kuyruktaki/işlenen TTS işi varken hedef kitap seçimi kilitlidir. Otomatik takibi durdurmak işi iptal etmez; manuel durum yenileme kullanılabilir.
- Otomatik ve manuel yenileme aynı istek sürerken tek durum/sayfa anlık görüntüsünü paylaşır. Hazır durumu, güncel imzalı sayfa cevabı başarılı olmadan gösterilmez.
- Eşzamanlı sıraya alma tıklamaları tek POST gönderir. Başarısız yazma isteği otomatik tekrarlanmaz.
- Başarılı yenileme eski hata mesajını temizler. Mağazada API yetkisi kaybolursa açık düzenleme/arşivleme diyalogları kapanır ve yeniden giriş formu görünür olur.
- Kitap Stüdyosu'nun mevcut beş adımı ve bağımsız POST giriş formları korunur.
- Git'e kayıtlı 88 üretilmiş Next.js dosyası yalnız bu dalın indeksinden çıkarılır. Yerel derleme dosyaları korunur; `tmp/ln-admin-dist/` kapsamlı ignore kuralı eklenir.

## İlgili sözleşme uçları

Next.js `/api/studio/books/:id` köprüsü `GET /admin/books/:id` ve `GET /admin/books/:id/pages` üzerinden gerçek kitap/sayfa verisini kullanır. TTS için `POST /admin/books/:id/pages/tts` ve `GET /admin/books/:id/pages/tts/:jobId` kullanılır. Durum `ExportJob`, sayfalar `BookPage`, metadata `BookUpsertRequest` alanlarından türetilir.

Mağaza `/api/store-items` köprüsü `GET/POST/PATCH/DELETE /admin/store-items` uçlarını kullanmayı sürdürür. Kimlik doğrulama `/api/store-session` üzerinden mevcut `/auth/login`, `/auth/me`, `/auth/refresh`, `/auth/logout` akışındadır.

## Doğrulama

Paylaşılan kaynakların bu PR'a alınan anlık görüntüsünde:

- `pnpm --filter @linooks/admin test`: **42/42 geçti**. Önceki mağaza/oturum/Studio testleri ve POST/nested-form kontrolleri korunur; yeni testler tek istekle yenileme, eşzamanlı enqueue ve sayfa yenileme hatasından kurtarmayı kapsar.
- `pnpm --filter @linooks/admin typecheck`: geçti.
- Değişen kaynaklarda Biome: geçti; `tsconfig.json` yalnız biçimlendirildi.
- `NEXT_PUBLIC_USE_MOCKS=false pnpm --filter @linooks/admin build`: geçti.

Bu turda yeni gerçek HTTP ve tarayıcı doğrulaması tamamlanmadı. Docker/PostgreSQL/Redis erişimi ve CUA bağlantısı kullanılamadığı için güncel çalışma zamanı sonucu ve “after” ekran görüntüsü bekleniyor. Yukarıdaki otomatik kontroller, güncel tarayıcı kanıtı yerine sunulmaz.

## Ekran kanıtı

Önce: Hafta 5'te gerçek API TTS sonucunun üç sayfada hazır olduğu görüntünün kopyasıdır. Oynatılmamış sayfalarda `0:00` görünümü bu turun süre önizleme düzeltmesine başlangıç oluşturur. Yalnız sentetik hesap/kitap verisi içerir; güncel Hafta 6 “after” kanıtı değildir.

![Önce — gerçek API TTS sayfa sesleri](screenshots/week6/before_tts.png)

Sonra: bekleniyor. Taslak PR, taze API/tarayıcı kontrolü ve güncel ekran görüntüsü eklendikten sonra son incelemeye alınmalıdır.
