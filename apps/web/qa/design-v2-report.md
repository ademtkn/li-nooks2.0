# Li-Nooks design v2 — teslim ve QA

9 Aralık 2026. Yalnız sentetik içerik; gerçek çocuk verisi kullanılmadı.

## Teslim

- `packages/ui`: semantic light/dark, typography/spacing/radius/shadow/motion tokenları;
  Button, Card, Badge, Input, Select, Modal, Tabs, DataTable, Mascot, EmptyState, StatCard,
  Progress ve ThemeToggle. Eski exportlar korunur. İnceleme: `/design-system` (noindex).
- Web: landing, üç giriş seçeneği, kurum girişi, çocuk raf/kitap/okuyucu/quiz,
  öğretmen/kurum çalışma alanı, pricing/privacy/terms yeni tasarımdadır.
- Admin: responsive shell, beş adımlı Book Studio, kütüphane, araçlar, kurumlar,
  planlar/kupon/wallet, raporlar ve mevcut diğer yönetim sayfaları.
- Mobil şart: [18a-MOBIL-TASARIM-SARTI.md](../design/18a-MOBIL-TASARIM-SARTI.md).
  36 S/P/Q ekranı, durumlar, tablet/foldable, güvenlik ve erişilebilirlik içerir.
  Lead, dosyayı `docs/18a-MOBIL-TASARIM-SARTI.md` hedefine taşır; mobil kod değiştirilmedi.

## Otomatik kontroller

Web/UI/admin typecheck ve web/admin production build geçti. Web 22, UI SSR 9,
admin 10 test geçti; Biome ve git diff whitespace kontrolü temizdir.
Kontrast testleri iki temada normal metin/action 4.5:1 ve odak/form sınırı 3:1 alt
sınırlarını doğrular. Bütün 1013 legacy anahtar, metadata ve placeholder eşitliği korunur.

## Gerçek Chrome / Playwright

[Web ayrıntıları](design-v2-web-report.md): 117 rota/dil/viewport kontrolü;
EN/RU/KY × 390/768/1440px. 29 WCAG 2 A/AA ve 2.1 AA axe taraması: 0 ihlal.
Public canonical/hreflang ve private noindex; tek h1, document lang, taşma ve JS hata kontrolleri geçti.

Çocuk: giriş → raf → kitap → okuyucu; sol/sağ dokunma bölgeleri, orta kontrol görünürlüğü,
klavye okları; bitir → quiz → 4 şık/doğru-yanlış → 100%, 3 yıldız, demo coin/rozet.
Quiz olmayan kitap güvenli 404 döndürür. Modal Escape ve odak dönüşü geçti.

Admin: kullanıcı/parola → OTP → metadata/kapak → 2 sayfa ekle/sırala/metin → TTS test
sesi → geçerli quiz → yayın öncesi kontroller → onay → katalogdaki Yayında satırı geçti.
13 axe taraması (login, açık/koyu özet ve temel yönetim rotaları): 0 ihlal.
Gerçek computed renkler açıkta `#f5f6fa`/`#0b7567`, koyuda `#10182b`/`#65d6c2`;
tema seçimi yenilemede korundu. 57 admin rota/viewport ziyareti (19 rota × 390/768/1440px) geçti. Responsive ziyaret özeti: [admin-v2-results.json](admin-v2-results.json).

Ortak kit: modal Escape/focus restore, sekmeler ArrowRight/Home/End ve tema persistence
klavyeyle doğrulandı. Üç giriş seçeneği görünür; dört gerçek maskot PNG'si HTTP 200 döndürdü.

## Görsel kanıt

[Önce/sonra klasörü](screenshots/design-v2/): landing, öğrenci, öğretmen, admin ve
Studio başlangıçları; yeni desktop/mobile, okuyucu/quiz sonuçları ve admin koyu tema.
Görseller üretim derlemelerinden, görünür varlıklar yüklendikten sonra alındı.

## Entegrasyon sınırları

Bu teslim tasarım ve mock arayüz akışlarıdır. OAuth, kayıt/ödeme, gerçek oturum/veli
doğrulaması, ses üretimi ve quiz ödülü üretime bağlanmış gibi gösterilmez. TTS demosu
konuşma yerine test tonu çalar. Hukuk metinleri onay bekleyen taslak olarak kalır.
Kök lockfile sahipliği lead'de: web/UI/admin React tipleri `~19.3.3` ile hizalandı,
admin test aracı eklendi; lead ortak lockfile'ı eşitlemelidir.
