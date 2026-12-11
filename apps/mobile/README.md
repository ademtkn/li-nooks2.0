# @linooks/mobile — Li-Nooks öğrenci uygulaması

Expo Router / React Native uygulaması; EN/KY/RU, telefon ve tablet düzenleri. Hafta 6 görsel hedefi [docs/24](../../docs/24-DESIGN-REFERENCE.md) ve 22 ekranlık PDF referansıdır. Her ekranın gerçek rota, API, boş/hata durumu ve açık sınırı [kabul eşlemesinde](qa/week6-acceptance.md) bulunur. Eski S/P/Q ekran kataloğu ek ürün bağlamıdır; henüz uygulanmayan rotaların teslim edildiği anlamına gelmez.

Uygulama **gerçek API kullanır**. Bağlantı kurulamayınca örnek öğrenci, kitap, ödev, istatistik veya ödül verisine geçmez.

## Yerel başlatma

Komutları monorepo kökünde çalıştırın. Workspace bağımlılıklarının kurulu, API'nin ve ona bağlı PostgreSQL/Redis'in hazır olması gerekir. API kurulumu için [API README](../api/README.md).

```sh
cp apps/mobile/.env.example apps/mobile/.env
pnpm --filter @linooks/mobile start
```

Tek mobil API ayarı:

```dotenv
EXPO_PUBLIC_API_URL=http://localhost:3001/api/v1
```

`EXPO_PUBLIC_*` değerleri istemci paketine girer; bu alana parola, token veya API sırrı koymayın. Değer değişince Expo geliştirme sunucusunu/paketi yeniden başlatın. Bu bayrak mock seçmez; yalnız API adresini belirler.

- Aynı Mac üzerindeki tarayıcı/iOS simulator için `localhost` kullanılabilir.
- Android emulator için API adresinde host makineyi gösteren `10.0.2.2` kullanın.
- Fiziksel cihazda `localhost` cihazın kendisidir; Mac'in cihazdan erişilebilen yerel IP adresini kullanın. API'nin dinlediği adres ve döndürdüğü imzalı medya URL'leri de cihazdan erişilebilir olmalı. Yerel API'deki `MEDIA_BASE_URL` buna uygun ayarlanır; kalıcı public medya bağlantısı oluşturulmaz.

Web önizleme ve yerel native çalıştırma:

```sh
pnpm --filter @linooks/mobile exec expo start --web
pnpm --filter @linooks/mobile ios
pnpm --filter @linooks/mobile android
```

`ios` / `android`, sırasıyla `expo run:ios` / `expo run:android` çalıştırır. Xcode/iOS Simulator veya Android SDK/emulator kurulumu gerekir; development native projeleri üretebilir. Bu komutların belgelenmesi cihazda başarılı derleme/test yapıldığı iddiası değildir.

## Kontroller ve paket çıktıları

```sh
pnpm --filter @linooks/mobile typecheck
pnpm --filter @linooks/mobile test
pnpm --filter @linooks/mobile build

pnpm --filter @linooks/mobile exec expo export --platform ios --output-dir .runtime/ios
pnpm --filter @linooks/mobile exec expo export --platform android --output-dir .runtime/android
```

`build` web statik çıktısını `.runtime/dist` altına üretir. Native `export`, JS/asset paketini üretir; imzalı `.ipa`/`.aab`, mağaza yayını veya iOS/Android cihaz kabul testi değildir. Testler Node test runner ile sentetik veriler üzerinde çalışır; gerçek çocuk verisi veya gerçek giriş bilgileri içermez. Güncel sonuç/kanıtlar [qa/](qa/) altında tutulur. Tarayıcı ekran görüntüsü bir web önizleme kanıtıdır; native ekran görüntüsü olarak sunulmaz.

## Mevcut akış ve rotalar

| Rota | Gerçek işlev |
|---|---|
| `/` | Marka/maskot, dil seçimi, Bireysel / Öğrenci & Kurum kapıları |
| `/login-individual` | Mevcut parent hesabıyla kullanıcı adı/e-posta + parola girişi |
| `/login-class` | Sınıf kodunun biçimini kontrol etme ve yetkili hesap akışına taşıma |
| `/profiles`, `/pin` | Velinin sahipli çocuklarını listeleme; sunucuda PIN doğrulama; gerçek çocuk ekleme |
| `/home`, `/explore`, `/search` | Gerçek ana sayfa/kitap/kategori/arama uçları, raflar ve filtreler |
| `/book/[id]`, `/reader/[id]` | Gerçek detay/sayfalar, imzalı medya, okuma/dinleme, ilerleme/tamamlama ve gerçek logdan devam |
| `/quiz/[id]` | Giriş → sorular → sunucuda değerlendirilen sonuç; gerçek coin/rozet cevabı |
| `/profile`, `/reading-log` | Aktif çocuğun istatistikleri, kazanılmış rozetleri ve yerel tarihle okuma günlüğü |
| `/avatar` | Sunucunun verdiği ücretsiz/sahipli avatarı önizleyip onaylı kaydetme |
| `/library` | Recent / cihazdaki Favorites / açıkça desteklenmeyen Downloaded durumu |
| `/assignments` | Gerçek ödevler, ayrık durum sayaçları, teslim tarihi ve filtreler |
| `/settings` | EN/KY/RU, yardım/SSS, sürüm ve henüz bağlanmamış servislerin açıklamaları |
| `/gate`, `/panel` | Aynı veli hesabını yeniden doğrulama ve sahipli çocukların sınırlı veli görünümü |
| `/register`, `/store`, `/messages` | Kullanılamayan işlevler için açık durum; sahte kayıt, satın alma veya mesaj yok |

UI-05–08 tek `BadgeCelebration`, UI-12/21 tek `ProfileSheet`, UI-18/19 tek kitaplık ekranıdır. Mavi-mor gece zemini, beyaz yuvarlak kartlar ve gerçek Akşumkar PNG'leri korunur. Ortak mobil bileşenler `src/components/ui.tsx`, mobil tasarım değerleri `src/theme.ts` içindedir. Alt gezinme Browse / Search / avatar / Library / Assignments; geniş ekranda yan gezinme, yatay geniş okuyucuda çift sayfa düzeni kaynakta bulunur. Görsel/native kabul durumu ayrıca QA raporundan okunmalıdır.

## API, oturum ve cihaz verisi

- Durum: Zustand oturum belleği + TanStack Query. İstek/cevap doğrulaması `@linooks/contracts`; hata cevabı `ApiError`. Parent bearer ve gereken çocuk uçlarında `X-Kid-Id` başlıkta taşınır.
- Giriş `POST /auth/login`, sahipli profiller `GET /kids`, PIN doğrulaması `POST /auth/kid` ile yapılır. **Public sınıf roster ucu yoktur.** Sınıf kodu tek başına hesap yetkisi veya özel çocuk verisine erişim sağlamaz; kod sonrası hesap girişi ve sahiplik/PIN doğrulaması gerekir. Öğretmen/admin token'ı mobil öğrenci oturumu yerine kullanılmaz.
- Access/refresh token, parola, PIN ve doğrulama yetkisi kalıcı depoya yazılmaz. Token/proof süreç belleğindedir; uygulamanın yeniden başlaması veya 401, yeniden giriş gerektirebilir. Profil/oturum değişimi epoch'u artırır, sorgu kapsamını değiştirir ve eski yanıtların yeni profile taşınmasını engeller.
- Kalıcı cihaz verisi yalnız dil tercihi (`linooks.locale`) ve parent+çocuk bazlı favori kitap ID'leridir. Favorilere signed URL, kapak, profil payload'ı veya token yazılmaz. Yazı hatasında favori eklenmiş gibi başarı gösterilmez.
- Okuma konumu cihazdaki tahminlerden değil, gerçek logun `pagesRead` (sunucunun monoton en ileri sayfası), modu ve kümülatif süresinden geri yüklenir. Tamamlanmış okumayı tekrar açmak yeni oturumdur. Tamamlama retry'ı son progress onayından sonra aynı donmuş POST gövdesini kullanır.
- Quiz'de cihaz cevap anahtarı veya ödül hesabı yoktur. Sonuç ve rozetler yalnız API cevabından; yeniden denemelerde aynı cevap/süre/Idempotency-Key korunur.
- Ses çalma `expo-audio` kullanır; `expo-av` kullanılmaz. Sayfanın gerçek `audioUrl`, `audioDurationMs` ve varsa `highlightMarks` verisi kullanılır. Ses yoksa dinleme kullanılabilir gibi sunulmaz.

## Henüz kullanılamayan işlevler

- Yeni hesap kaydı, parola sıfırlama ve mobil Google/Apple OAuth akışı bağlı değildir; mevcut API parent hesabıyla giriş yapılır.
- Public sınıf doğrulaması/roster ve ayrı eğitimci mobil girişi yoktur. Kodla ön doğrulama yapıldığı veya sınıftaki tüm öğrencilerin açıldığı iddia edilmez.
- Mobil ücretli plan/IAP/Google Play Billing ve mağaza satın alma akışı yoktur. Avatar ekranı yalnız gerçek ücretsiz/sahipli öğeleri kaydeder; ücretli hak icat etmez.
- Offline medya indirme, indirilmiş kitap okuma, offline PIN/hash veya ertelenmiş senkronizasyon kuyruğu yoktur. Downloaded sekmesi bunu açıklar; ağ yokken API hatası gösterilir, kayıt tamamlandı denmez.
- Mailbox tercihleri/mesaj servisi ve OTA/Check Updates entegrasyonu yoktur. Açıklama diyalogları başarı, güncel sürüm veya gönderilmiş mesaj üretmez.
- Kazanılmamış rozet kataloğu ve yapılandırılmış eşik bilgisi sözleşmede verilmediği için hayali kilitli rozetler/koşullar oluşturulmaz.

Bu sınırlamalar ve cihaz/tablet/erişilebilirlik kontrollerinin son durumu [Hafta 6 kabul eşlemesinde](qa/week6-acceptance.md) açıkça tutulur.
