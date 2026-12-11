# Hafta 5 API final QA raporu

Yerel API kabul kontrolleri geçti: **385 birim testi / 35 suite**, **93 gerçek HTTP integration testi / 9 suite**, workspace typecheck ve API/web/admin build'leri yeşil. Gerçek Google/Apple istemci kimlikleri henüz oluşturulmadığından **B-01 canlı sağlayıcı kabulü açık** kalır. Bu rapor yerel test kanıtıdır; CI başarısı, dağıtım veya açılmış PR iddiası değildir.

## Uygulanan kapsam

Yollar `/api/v1` ön ekiyle sunulur; istek/cevaplar `@linooks/contracts` şemalarıyla, hatalar `ApiError` biçimiyle doğrulanır.

| Alan | Uçlar ve doğrulanan davranış |
| --- | --- |
| OAuth | `GET /auth/oauth/{provider}/url`, `POST /auth/oauth/{provider}`. Google tokeninfo ve Apple JWKS doğrulaması; issuer/audience/expiry/nonce; tek kullanımlık web state'i; aynı provider/subject hesabının korunması. E-posta eşitliği mevcut öğretmen/admin hesabına otomatik bağlama sağlamaz. Yeni hesap veli/Free olur. |
| Abonelik | `GET /plans`, `GET /subscriptions/me`, `GET /subscriptions/upgrade-options`, `POST /subscriptions/checkout`, `POST /subscriptions/redeem`, `POST /webhooks/payment/{provider}`. Veli/kurum kapsamı, 15 dakikalık checkout intent'i, imza/tazelik ve replay koruması, atomik kod limiti ve audit kayıtları. Abonelik yoksa `/me` 404 ve `currentPlan: null`; sözleşmeye aykırı sıfır fiyatlı `Plan` yoktur. |
| Raporlar | `GET /classes`, `POST /reports`, `POST /reports/export`, `GET /reports/exports/{jobId}`. Öğretmen/kurum kapsamı gerçek DB verisinden türetilir; tarih/filtre doğrulaması, bağımsız kuyruk, sahiplik denetimi, özel CSV ve kısa ömürlü imzalı indirme. |
| TTS | `POST /admin/books/{id}/pages/tts`, `GET /admin/books/{id}/pages/tts/{jobId}`. Admin kapsamı, kuyruk işi ve durum sorgusu, özel ses çıktısı. Geliştirme adaptörü test tonu üretir; gerçek Polly konuşma sentezi veya ücretli AWS çağrısı olarak gösterilmez. |
| Çalıştırma | API'ye ait Docker geliştirme komutu, committed migration uygulaması ve PostgreSQL/Redis readiness kontrolü. API 3001'de sağlıklı; medya imzası, rate limit ve audit gerçek konteynerde doğrulandı. |

Ödeme yalnız açıkça etkinleştirilen **üretim dışı FinansLine stub**'ıdır. Redirect tek başına erişim açmaz; imzasız webhook reddedilir. İmzalı test olayı en fazla yedi günlük `trialing` erişim ve `0.00 / stub_confirmed` kaydı üretir; gerçek tahsilat veya ödenmiş abonelik iddiası yoktur. Tanımlı yüzde 100 erişim kodu, transaction/row lock altında bir kez uygulanır.

## Kalite kapıları

| Kontrol | Son doğrulanan sonuç |
| --- | --- |
| API birim testleri | **385/385 PASS**, 35/35 suite |
| İzole tam HTTP integration | **93/93 PASS**, 9/9 suite; 56,746 saniye |
| Quiz fixture regresyonu | **9/9 PASS**, geliştirme seed'i olmayan yeni migrated DB |
| Workspace typecheck | **7/7 görev başarılı** |
| API build | **PASS** |
| Web build | **PASS** |
| Admin build | **PASS** |

Tam HTTP paketi auth, kitap/içerik, quiz, store, OAuth, abonelik, rapor, TTS ve şema suite'lerini kapsar. Çalıştırıcı geçici PostgreSQL veritabanı, Redis DB 15 ve benzersiz kuyruk prefix'i kullanır; test verileri sentetiktir. Geliştirme/üretim seed'ine ve gerçek çocuk verisine dayanmaz.

Quiz'in sonradan tam puan rozetini sınayan fixture artık kendi `perfect_quizzes=1` rozetini oluşturur ve yalnız sahip olduğu ID'yi temizler. Yüzde 50'lik başarılı denemenin bu rozeti vermediği, sonraki yüzde 100 sonucun verdiği ve coin'in ikinci kez kazanılmadığı doğrulandı.

Tekrar komutları:

```sh
pnpm --filter @linooks/api exec jest --runInBand
pnpm --filter @linooks/api test:integration --testTimeout=90000
pnpm --filter @linooks/api test:integration --testPathPattern=quizzes.integration-spec --testTimeout=90000
pnpm typecheck
pnpm --filter @linooks/api build
pnpm --filter @linooks/web build
pnpm --filter @linooks/admin build
```

Yerel servis URL'lerinde IPv4 (`127.0.0.1`) kullanılarak son koşu tamamlandı. Host build yükü altındaki 30 saniyelik hook sınırından sonra tam paket 90 saniyelik test bütçesiyle sakin koşuda geçti. Önceki bağlantı/timeout sonuçları güncel bir API kod hatası veya süren kabul engeli olarak sunulmaz.

## Gerçek çalışma ve tarayıcı kanıtı

[Konteyner QA raporu](week5-runtime.md) son API'nin 3001'de health 200 ve Docker `healthy` olduğunu; PostgreSQL/Redis'in sağlıklı kaldığını; imzalı özel medyanın 200, aynı nesnenin imzasız isteğinin 403 döndüğünü kaydeder. Ayrı sentetik istemcinin on başarısız girişinden sonra 429 üretildiği ve on `auth.login_failed` audit satırının oluştuğu da doğrulandı. Mevcut DB/Redis volume'leri korunmuştur.

Root'un gerçek tarayıcı kontrolünde API modunda yeni/Free hesabın pricing durumu, ödeme etkinleştirmeyen checkout intent'i, öğretmen/kurum DB raporları ve CSV export'unun ready durumu görüldü. Kayıtlı yerel ekran kanıtları:

- [Checkout stub / bekleyen test adımı](../../web/qa/screenshots/week5/after_checkout_stub.png)
- [Öğretmen API raporu](../../web/qa/screenshots/week5/after_teacher_api_report.png)
- [Kurum API raporu](../../web/qa/screenshots/week5/after_school_api_report.png)
- [Sağlayıcı ayarı eksikken OAuth durumu](../../web/qa/screenshots/week5/after_oauth_unavailable.png)

Bu görüntüler canlı sağlayıcı girişi veya gerçek ödeme kanıtı değildir. Ayrıntılı pricing/stub sınırları [web abonelik QA notunda](../../web/qa/week5-subscriptions.md), OAuth ayarları ve protokol sınırları [OAuth QA notunda](week5-oauth.md) açıklanır.

## Açık kalan kabul ve dağıtım sınırları

Google Cloud uygulaması ve Apple Services ID kullanıcı tarafından henüz oluşturulmadı. Kayıtlı callback, gerçek izin/iptal ekranı ve canlı token kabulü tamamlanana kadar **B-01 kapatılmaz**. Google localhost callback'i geliştirmede kullanılabilir; Apple için kayıtlı HTTPS domain gerekir. Bu eksiklik sahte token kabulüyle veya gerçekmiş gibi çalışan mock ile kapatılmadı.

Google tokeninfo'nun üretim kullanımı için sağlayıcının sınırlamaları ve Next OAuth proxy'sinde ortak API IP kotası dağıtım notlarıdır. Güvenilir ingress kimliği/imzalı istemci bucket'ı kurulmadan genel `trustProxy` veya istemcinin seçebildiği `X-Forwarded-For` açılmaz. Mevcut kod bu ek edge tasarımını uyguladığını iddia etmez.

Teslim PR'ları: [API #8](https://github.com/ademtkn/li-nooks2.0/pull/8),
[web #9](https://github.com/ademtkn/li-nooks2.0/pull/9),
[admin #10](https://github.com/ademtkn/li-nooks2.0/pull/10). Main'e merge yapılmadı.
API ve web CI işleri hesap faturalama kilidi yüzünden adım başlatmadan durdu:
[API iş notu](https://github.com/ademtkn/li-nooks2.0/actions/runs/48840577413/job/150179123722),
[web iş notu](https://github.com/ademtkn/li-nooks2.0/actions/runs/48840638559/job/150179343054).
Yerel test başarısı CI yeşil olarak sunulmaz.

Admin'de son tarayıcı kontrolü ayrıca iç içe form / varsayılan GET sorununu buldu ve kapattı.
Gerçek API kartı yerel form dışına alındı; POST/topoloji regresyonu eklendi. Son admin sonucu
**39/39 test + typecheck + API-mode build PASS**. Sentetik test parolası yenilendi ve eski
oturumlar iptal edildi. Temiz URL ile gerçek API girişi, üç sayfalı BullMQ işinin hazır durumu
ve imzalı test tonunun 1.071 saniye oynatılması doğrulandı. Ayrıntı ve önce/sonra görüntüleri
[admin QA notundadır](../../admin/qa/week5-tts.md).
