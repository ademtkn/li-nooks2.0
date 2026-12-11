# @linooks/web — Next.js (Sahip: Codex)

Claude Code'un Hafta 1 ana site, i18n ve paylaşılan UI çıktıları Codex'e devredildi
(`docs/04-GOREV-DAGILIMI.md`). Codex, `apps/api` ile birlikte `apps/web` ve `packages/ui`
sorumluluğunu sürdürüyor. `packages/contracts` yalnızca lead tarafından değiştirilir.

## Görev
1. **Ana site:** özgün Li-Nooks lacivert/mavi/sarı paletiyle v2 tasarım; gerçek baykuş ve içerik varlıkları korunur.
   Varlıklar `public/` altına kopyalanır; kaynak liste: `docs/07-MARKA-ALAN-ADLARI.md`.
2. **Öğrenci web:** giriş → anasayfa → keşfet → okuyucu → quiz (ekran şartnamesi:
   `planlama/Li-Nooks_Mobil_Ekran_Tasarimi.md` S-serisi ekranlarla birebir uyumlu).
3. **Öğretmen paneli** (`/dashboard`) ve **kurum paneli** (`/deputy-dashboard`).
4. `packages/ui` sahibi de bu ekibin — ortak bileşenler orada.

## Hafta 2 devir akışları

- `/login`: öğretmen, veli ve öğrenci seçenekleri; `/login-deputy`: kurum demosu.
- `/kid`: şifre kartı formu veya şifresiz okuma demosu. Veli seçenekleri demo veli kapısının
  arkasındadır.
- `/kid/home` → `/kid/book/[id]` → `/kid/reader/[id]`: kitap rafı, kitap ayrıntısı ve dört sayfalık
  örnek okuyucu. Sayfa düğmeleri, yön tuşları, bitirme ekranı ve yeniden okuma bulunur.
  Tarayıcıda yalnızca demo kitap kimliğiyle son sayfa numarası tutulur; okuma kaydı API'ye yazılmaz.
- `/dashboard`: sınıfa göre özet, son etkinlik ve ödevler; `classes`, `students`, `reading`,
  `assignments`, `quizzes`, `library`, `reports`, `profile` alt sayfaları. Öğrenci ekleme/toplu
  içe aktarma önizlemesi, grup filtresi, ödev oluşturma/düzenleme, kitap arama ve atama çalışır.
- `/deputy-dashboard`: `teachers`, `classes`, `school-report`, `school-subscription`, `profile`.
  Öğretmen/sınıf ekleme ve düzenleme, öğretmen atama, sınıf ayrıntısı, dönem/sınıf filtreli
  grafikler ve CSV/JSON raporu; planlar yalnızca önizlenir.
- `/pricing`: Free başlangıcı, yetişkin kapısı, seçili planı inceleme ve demo onayı. Onaydan sonra
  ücretsiz okumaya dönülür; ödeme alınmaz ve Premium erişimi açılmaz.
- `/` ana site; `/privacy` ve `/terms` henüz onaylanmış hukuki metin içermeyen iskeletlerdir.

`/kid/quiz/[id]`: giriş → 4 şık/doğru-yanlış → ikon+metin geri bildirimi → skor/yıldız/demo coin/rozet.
Quiz yalnız mock kitabın `hasQuiz` metadata'sı doğruysa açılır. Geçersiz kitap/quiz kimlikleri
bulunamadı ekranına gider. `/kid/explore` dil, yaş, başlık ve quiz filtreli okuma odasıdır;
kitap ayrıntısı, okuyucu ve quiz ile aynı demo kimliklerini ve sayfa bilgisini kullanır.

## Giriş ve Free önizlemesi

Google, Apple ve e-posta seçenekleri tamamlanabilir **demo akışlarıdır**. Sağlayıcılara bağlanılmaz,
hesap veya gerçek oturum oluşturulmaz. E-posta formu `EmailRegisterRequest`, kimlik formu
`LoginRequest` ile doğrulanır; gönderim ve doğrulama hatası sonrasında alanlar temizlenir.
E-posta, şifre veya token uygulama depolamasına yazılmaz. `auth-demo.ts`, başarılı kayıt önizlemesinden
yalnızca doğrulama sonucu döndürür; `ApiError` kodlarını güvenli, çevrilmiş mesajlarla gösterir.

Üç seçenek de Free önizleme onayından `/kid/home` yoluna ilerler. Veli kapısındaki çarpma sorusu
açıkça demo olarak etiketlidir; gerçek yetişkin kimliği doğrulaması değildir. Native dialog,
klavye ile kapatma, odak yönetimi ve küçük ekranlarda kaydırma sağlar.

## Kurallar
- Alan adları: `www.li-nooks.com` (varsayılan `en`) + `www.li-nooks.kg` (varsayılan `ky`);
  `rel=canonical` + `hreflang` (bkz. `docs/07`).
- Dil dosyaları: `src/../locales/{en,ru,ky}.json` (1013 anahtar `w1..w1013`) + `meta.json`
  (anahtar → ekran) — i18n bu dosyalara bağlanır; `{placeholder}` birebir korunur (docs/12).
- Maskot: `public/home/mascot/*.png` GERÇEK dosyalar (docs/12); `packages/ui` Mascot bileşeni.
- Giriş seçenekleri: Google · Apple · E-posta (docs/02 kimlik bölümü).
- API hazır olana kadar `src/mocks/` kullan; sözleşme tipleri `@linooks/contracts`'tan.
- Çocuk güvenliği: dış link yok, reklam yok, PIN kapıları aynı kurallarla (bkz. mobil şartname §9).

## Çalıştırma

```bash
pnpm install && pnpm contracts:build
cp apps/web/.env.example apps/web/.env.local
pnpm --filter @linooks/web dev        # http://localhost:3000
pnpm --filter @linooks/web test       # i18n, sözleşme/mock, auth ve panel yardımcı testleri
pnpm --filter @linooks/web typecheck
pnpm --filter @linooks/web build
```

`.tooling/` yalnızca yerel QA araçlarının geçici bağımlılık alanıdır; uygulama kurulumunun veya
çalışma zamanının bir parçası değildir. Normal kurulum yukarıdaki pnpm akışıdır.

## Veri ve QA

`src/lib/api.ts`, `src/lib/reader-api.ts` ve `src/lib/dashboard-api.ts` ekran verilerini
`src/mocks/` üzerinden sağlar. Cevaplar `@linooks/contracts` şemalarıyla doğrulanır; gerçek çocuk
verisi kullanılmaz. Mevcut API uçlarına HTTP bağlantısı bu adaptörlerde yapılacaktır.
Okuyucu görselleri uygulama içindeki özgün demo SVG'lerdir; üretim kitapları için kısa ömürlü,
sunucuda imzalanmış medya URL'leri kullanılacaktır.

Devir bulguları ve açık eksikler [qa/bugs.md](qa/bugs.md) içinde, tarayıcı kanıtları
[qa/screenshots/](qa/screenshots/) altında tutulur. Bu görevde `docs/bugs.md` veya diğer paylaşılan
dokümanlar değiştirilmez.

## Dil (i18n)

- Öncelik: `?lang=ru` → `ln_locale` çerezi → alan adı (`.kg` → `ky`, diğerleri → `en`).
- Adresler öneksizdir; `src/middleware.ts` içeride `app/[locale]/` yoluna yönlendirir.
- Eski `w1..w1013` anahtarları değiştirilmez. Yeni metinler isimli anahtarla (`home.hero.title`)
  aynı dosyalara ve `meta.json`'a eklenir. Dosyalar xlsx'ten yeniden üretilirse bu anahtarlar
  korunmalıdır.
- İstemci bileşenine yeni bir `w*` anahtarı gerekiyorsa `src/i18n/dictionary.ts` → `panelKeys`.
- canonical/hreflang `src/components/seo-links.tsx` ile basılır (`metadata.alternates` kök yolda
  `?lang=` kısmını siliyor).

## Yayın notu

Aynı adres, çereze ve alan adına göre farklı dilde döner. Önde bir CDN/proxy HTML önbelleklerse
anahtara `Host` + `ln_locale` çerezi eklenmeli ya da HTML önbelleklenmemelidir.

## Bilerek geçici olanlar

| Konu | Durum |
|---|---|
| Veri | Sözleşmeyle doğrulanan mock adaptörleri; gerçek API `fetch` bağlantısı bekliyor |
| OAuth/kayıt | Demo; gerçek Google/Apple doğrulaması, callback ve e-posta kaydı bağlı değil |
| Oturum/rol | Gerçek oturum ve üretim rota/rol guard'ları bekliyor; paneller demo olarak açık |
| Veli kapısı | Demo çarpma sorusu; gerçek veli doğrulaması (S-90) bekliyor |
| Okuyucu | Dört sayfalık örnek hikâye, dokunma/klavye ve quiz geçişi; ses ve sunucu ilerlemesi bağlı değil |
| Plan/ödeme | Mock önizleme; gerçek checkout, ücretlendirme ve Premium yetkilendirmesi yok |
| Mağaza/sosyal bağlantıları | `src/config/site.ts` içinde kapalı |
| Kitap kapakları | Ana sayfada mevcut siteden 7 yerel kapak; öğrenci demosunda özgün sentetik SVG kapaklar |
| Fiyatlar, gizlilik, şartlar | Onaylanmış fiyat veya hukuki metin yok; fiyat uydurulmaz, kontrattaki pozitif yer tutucu arayüzde gösterilmez |

## Tasarım ve inceleme

Ortak token/bileşen kaynağı `@linooks/ui`; açık/koyu semantik yüzeyler, 8pt grid,
120–240ms hareket, görünür odak ve reduced-motion desteği vardır. Çocuk alanı koyu ve
büyük dokunma hedefli; öğretmen/kurum çalışma alanı beyaz başlık, yatay gezinme, okunaklı
açık yüzeyler ve özgün lacivert/mavi/sarı vurgular kullanır.
`/design-system` no-index bileşen referansıdır; modal, klavye sekmeleri, form hataları, tablo
ve tema seçimi burada incelenebilir. Çocuk navigasyonunda bulunmaz.

Önce/sonra kanıtları `qa/screenshots/original-parity/` altında, son test raporu
`qa/original-parity-report.md` içindedir. Mobil kod yazılmadı; lead'in `docs/18a-MOBIL-TASARIM-SARTI.md`
hedefine taşıyacağı bütün S/P/Q ekran şartı `design/18a-MOBIL-TASARIM-SARTI.md` olarak teslim edilir.
Mevcut 1013 w anahtarı, üç dil ve canonical/hreflang korunur.

## Eski platformla uyumlu çalışma alanları

Öğretmen ve kurum bölümleri [eski Li-Nooks](https://li-nooks.com/) iş akışları incelenerek
genişletildi. [Vooks](https://www.vooks.com/) kitap keşfi ve
[Kids A–Z](https://www.kidsa-z.com/ng/) sade öğrenci girişi için kullanılabilirlik referansıdır;
özgün Li-Nooks marka renkleri `packages/ui` içinde korunur.

`WorkspaceProvider` içindeki tek, bellekte tutulan sentetik veri kaynağı aynı oturumda
öğrenci/sınıf/ödev değişikliklerini bütün özetlere yansıtır. Sayfa yenileme demoyu sıfırlar.
Gerçek kimlik doğrulaması veya sunucu yetkilendirmesi sağlamaz. Parola/PIN değerleri
kaydedilmez; öğrenci kartları yalnızca hazırlık durumunu gösterir. Rapor dışa aktarması
yalnızca sentetik veriyi içerir ve CSV formül öneklerini etkisizleştirir.

Yeni çalışma alanı metinleri `workspace-copy.ts` ve `teacher-copy.ts` içinde KY/RU/EN
olarak tiplenir ve test edilir. API adaptörleri bağlanırken sözleşme ve kapsam sınırları için
[parite QA raporuna](qa/original-parity-report.md) bakılır. Güncel önce/sonra görüntüleri
`qa/screenshots/original-parity/` altındadır; canlı siteden kişisel veri veya giriş bilgisi içermez.

## Orijinal panel paritesi — 9 Aralık

`docs/21` P1–P9: öğretmen ana sayfası giriş talimatı/kod kopyalama → durum filtreli son
ödevler → öğrenci/kitap/zaman ve günlük özet → tek diyalogda ödev → sınıf/hesap ayarları
sırasını izler. Kurumda dört ana özet kartı, istatistikler, sınıf/öğretmen yönetimi, okul
geneli ödevler, raporlar, logo/iletişim ve abonelik süresi/yükseltme önizlemesi bulunur.

Kurumun sınıf kodu ve öğretmen branşı, mevcut sözleşmelerin dışında yeni bir API alanı
iddia etmeden yerel önizleme seçenekleri olarak tutulur. Enrollment düzenlenebilir sahte
sayaç değildir; gerçek sentetik sınıf listesinden hesaplanır. Okul ayarları `School` ve
mevcut iletişim şemaları üzerinden doğrulanır. Dosya logosu yerel PNG/JPEG/WebP önizlemesidir.

Admin Book Studio kaynakları bu turda main ile aynı tutulur. P10–P12 mobil iki kapılı giriş
tasarımı `design/18a-MOBIL-TASARIM-SARTI.md` içinde lead'e teslim edilir; mobil kod değişmez.
# Hafta 5 bağlantıları

`NEXT_PUBLIC_USE_API=true` ile pricing ve öğretmen/kurum raporları gerçek API kullanır.
Öğretmen/kurum girişleri aynı sekmedeki RAM oturumuna bağlanır; erişim süresi bittiğinde
yeniden giriş istenir. Varsayılan mock önizlemeler korunur.

Google/Apple düğmeleri her iki modda da gerçek sağlayıcı akışını başlatır. API'de kayıtlı
client ID ve callback allowlist'i gerekir; boş ayarlar sahte başarı üretmez. Apple için
HTTPS origin ve sunucuya özel `OAUTH_COOKIE_SECRET` ayarlayın. Örnekler `.env.example` içinde.

[Uçlar, testler ve ekran kanıtları](qa/week5-connected-flows.md).
