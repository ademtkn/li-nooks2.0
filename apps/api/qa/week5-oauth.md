# Hafta 5 OAuth doğrulama ve kurulum notu

## Teslim sınırı

Google ve Apple uygulama kimlikleri henüz oluşturulmadı. Sağlayıcıya gerçek yönlendirme, izin ekranı, kayıtlı callback eşleşmesi ve canlı ID token ile tarayıcı girişi bu nedenle doğrulanmış değildir. B-01 için bu dış yapılandırma ve canlı kabul turu hâlâ gereklidir. Sentetik testlerin geçmesi canlı sağlayıcı onayı olarak değerlendirilmez.

Uygulama gerçek token doğrulama kodunu çalıştırır; üretime açık bir sahte token kabul bayrağı yoktur. Testler yalnız sabit Google tokeninfo / Apple JWKS isteklerinin yanıtlarını değiştirir. HTTP testlerinde JWT oturumu, rol korumaları, PostgreSQL ve Redis gerçektir.

## Yapılandırma

API sunucusu için OAuth anahtarları [API örnek ortam dosyasında](../.env.example) yer alır:

| Değişken | Anlamı |
| --- | --- |
| `GOOGLE_CLIENT_ID` | Google Cloud'da oluşturulan uygulamanın istemci kimliği. Boş bırakılırsa Google girişi kullanılamaz; yapılandırılmış gibi gösterilmez. |
| `APPLE_CLIENT_ID` | Bu web akışı için kaydedilen Apple Services ID. Boş bırakılırsa Apple girişi kullanılamaz. IAP için kullanılan `APPLE_SHARED_SECRET` bunun yerine geçmez. |
| `OAUTH_REDIRECT_URIS` | API'nin kabul edeceği kayıtlı callback adresleri; virgülle ayrılmış **tam URL** listesi. Protokol, host, port, path ve query değerleri eşleşmelidir. |
| `RATE_LIMIT_AUTH_MAX` | Kimlik uçlarının IP başına ortak penceredeki kotası; örnek değer `10`. |
| `RATE_LIMIT_WINDOW_SECONDS` | Kota penceresi; örnek değer `60`. |

API uygulamasının ortak başlangıç ayarları da gereklidir: `DATABASE_URL`, `REDIS_URL`, ayrı `JWT_SECRET` / `JWT_REFRESH_SECRET`, JWT süreleri ve issuer/audience, medya imzalama ayarları. Bütün anahtarlar örnek ortam dosyasında açıklanır. İzole test çalıştırıcısı kendi PostgreSQL veritabanını ve kuyruk ad alanını oluşturur; geliştirme veritabanını sıfırlamaz.

Web için [web örnek ortam dosyası](../../web/.env.example):

| Değişken | Anlamı |
| --- | --- |
| `API_URL` | Yalnız web sunucusunun kullandığı API kökü; yerelde `http://localhost:3001/api/v1`. Boşsa public API adresine, o da boşsa yerel köke döner. |
| `OAUTH_WEB_ORIGIN` | İsteğe bağlı origin sabitlemesi; örneğin `http://localhost:3000` veya `https://www.li-nooks.com`. Path ve sonda `/` içermez. Boş/yalnız boşluksa gelen isteğin origin'i kullanılır; API'nin kesin callback allowlist'i yine uygulanır. Doluysa gelen origin ile eşleşmelidir. |
| `OAUTH_COOKIE_SECRET` | Apple'ın kısa süreli oturum aktarımını AES-GCM ile şifreleyen, en az 64 karakterli ayrı rastgele sunucu sırrı. `NEXT_PUBLIC_` öneki kullanılamaz ve JWT/medya anahtarıyla paylaşılmaz. |
| `NEXT_PUBLIC_API_URL` | Tarayıcıdaki ortak API istemcilerinin kökü; sır değildir. Sunucu için `API_URL` tercih edilir. |
| `NEXT_PUBLIC_USE_API` | `true` gerçek API oturumunu/katalog ve pricing akışlarını açar. Varsayılan `false` mevcut çalışma önizlemelerini korur. Bu bayrak API tarafında token doğrulamasını gevşetmez. |

Gerçek sırlar, ID token'lar, kullanıcı parolaları, PIN'ler ve bearer token'lar bu rapora veya örnek ortama yazılmaz. `NEXT_PUBLIC_API_DEMO_USERNAME` yalnız isteğe bağlı sentetik kullanıcı adıdır; parola/PIN sağlamaz.

### Kayıt edilecek iki callback

| Sağlayıcı | Yerel/geliştirme | HTTPS dağıtımı |
| --- | --- | --- |
| Google | `http://localhost:3000/oauth/callback?provider=google` | `https://www.li-nooks.com/oauth/callback?provider=google` |
| Apple | `localhost` veya IP tabanlı callback canlı Apple için kullanılamaz. Kayıtlı bir HTTPS domain gerekir. | `https://www.li-nooks.com/api/oauth/apple/callback` |

Kullanılan adres hem sağlayıcı paneline hem API `OAUTH_REDIRECT_URIS` listesine kaydedilir. `.kg` veya başka bir dağıtım origin'i kullanılacaksa onun tam callback adresleri de ayrıca kaydedilir. Google HTTP localhost istisnası geliştirme içindir. Apple HTTPS domain ve scope istendiğinde `form_post` gerektirir. [Google OIDC referansı](https://developers.google.com/identity/openid-connect/reference), [Apple web authorization rehberi](https://developer.apple.com/documentation/signinwithapple/incorporating-sign-in-with-apple-into-other-platforms).

Google yalnız `response_type=id_token` ister; kullanılmayan Google access token'ı talep edilmez. Apple `response_type=code id_token`, `scope=email`, `response_mode=form_post` kullanır. Bu turda Apple authorization-code değişimi veya sağlayıcı refresh token saklama uygulanmaz; platform kendi access/refresh JWT oturumunu verir.

## Uçlar ve oturum sınırları

API yollarının ön eki `/api/v1`'dir:

| Uç | Sözleşme / davranış |
| --- | --- |
| `GET /auth/oauth/{provider}/url?redirectUri=...` | `OAuthUrlResponse`; kayıtlı callback için rastgele state ve nonce üretir. State'in özetiyle anahtarlanan Redis kaydı 600 saniyeliktir. |
| `POST /auth/oauth/{provider}` | `OAuthLoginRequest` alır, doğrulamadan sonra `LoginResponse` verir. Web callback'i `X-OAuth-State` taşır ve beklenen nonce'a bağlanır. Path/body sağlayıcı uyuşmazlığı `400`, geçersiz token/state `401`, korunan veya devre dışı hesap `403`; eksik sağlayıcı ayarı `503` olur. Hatalar `ApiError` biçimindedir. |
| `GET /auth/me` | Dönen bearer'ın gerçek yerel oturum ve güncel hesapla çalıştığını doğrular. |
| `GET /subscriptions/me` | Yeni OAuth velisinde abonelik satırı yoktur: `404 NOT_FOUND`, yani Free. Sıfır fiyatlı yapay `Plan` üretilmez. |

Web sunucu yolları:

| Uç | Davranış |
| --- | --- |
| `GET /api/oauth/start` | Sağlayıcı URL'sini API'den alır; hedef dönüş yolu allowlist'i uygular. Google için HttpOnly/Lax flow cookie; Apple HTTPS için Secure/HttpOnly/SameSite=None `__Host-` cookie üretir. |
| `POST /api/oauth/complete` | Aynı origin, HttpOnly flow cookie ve state eşleşmesini denetler; API'ye token/state iletir. Başarılı oturum yalnız JSON gövdesindedir, flow cookie silinir. |
| `POST /api/oauth/apple/callback` | Apple `form_post` sonucunu ve state'i doğrular. Oturumu 60 saniyelik şifreli Secure/HttpOnly/Strict handoff cookie'sine alıp temiz callback adresine `303` döner. |
| `POST /api/oauth/consume` | Yalnız aynı origin için şifreli handoff'u çözer, süresini kontrol eder, `LoginResponse` döner ve aktarım cookie'lerini siler. |

Callback UI Google fragment'ini ilk istemci etkisinde URL'den temizler; yerel JWT'ler URL'ye veya localStorage'a yazılmaz. Kabul edilen access/refresh token'lar sekmenin özel RAM oturumunda tutulur. Apple iptalinde token doğrulama isteği yapılmadan flow temizlenir. Hatalı/çok büyük gövdeler, yabancı origin, yanlış state, değiştirilmiş veya süresi geçmiş handoff reddedilir.

Hesap eşleştirmesi doğrulanmış `(provider, subject)` ile yapılır. E-posta eşitliği tek başına mevcut öğretmen/admin hesabına bağlama veya rol yükseltme sağlamaz. Yeni hesap yalnız veli olarak ve abonelik olmadan oluşturulur. Devre dışı hesap oturum alamaz. Web state'i doğrulamadan sonra atomik `GETDEL` ile tüketilir; eşzamanlı iki callback yalnız bir oturum oluşturur.

Bu tek kullanımlık garanti **state taşıyan web callback'i** içindir. Sözleşmedeki doğrudan/native ID token girişi state'siz de çalışır; geçerli bir ID token'ın süresi içinde yeniden sunulması ayrıca tek kullanımlık yapılmamıştır. Native akış için daha güçlü replay bağlaması istenirse ayrı nonce/challenge tasarımı ve sözleşme kararı gerekir.

## Üretim öncesi notlar

Google tokeninfo HTTPS POST doğrulaması bu haftanın sözleşmesine uygun uygulanmıştır. Google bu uçla doğrulamayı geliştirme/debug için tanımlar; üretimde kota ve aralıklı sağlayıcı hataları nedeniyle önbellekli JWKS imza doğrulaması veya resmî doğrulama kütüphanesi tercih edilmelidir. [Google backend doğrulama rehberi](https://developers.google.com/identity/sign-in/web/backend-auth).

Apple imzası sabit resmî JWKS adresinden alınan anahtarlarla ve RS256 allowlist'iyle doğrulanır; issuer/audience/expiry/nonce kontrolleri ayrıca yapılır. İnceleme sırasında [Apple'ın yayımladığı anahtarlar](https://appleid.apple.com/auth/keys) RSA/RS256 idi. [Apple kimlik doğrulama rehberi](https://developer.apple.com/documentation/signinwithapple/verifying-a-user).

**Proxy IP kotası:** Web sunucusunun API'ye yaptığı OAuth çağrıları Fastify `trustProxy: false` altında aynı sunucu IP'sini paylaşır. Start ve complete birlikte iki auth isteğidir; varsayılan 10/60 saniye kotası yaklaşık beş toplam giriş/dakikada tükenebilir. Anonim start istekleri başka kullanıcıların girişini de geçici olarak engelleyebilir. Bu dağıtım sınırı çözülmeden yalnız auth kotasını körlemesine yükseltmek uygun bir istemci ayrımı sağlamaz.

Önerilen dağıtım sınırı: güvenilir ingress, istemcinin gönderdiği forwarding/proxy başlıklarını temizleyip gerçek istemci kimliğini belirler. Next, ham IP'yi taşımak yerine ayrı sunucu sırrıyla HMAC bucket türetir ve `{timestamp, method, path, bucket}` bilgisini imzalar. API yalnız imzası ve tazeliği doğrulanan proxy kimliğinde bu bucket'ı kullanır; diğer isteklerde gerçek `request.ip` kalır. İmza anahtarı istemciye açılmaz. Güvenilir ingress kaynağı kurulmadan `X-Forwarded-For` veya genel `trustProxy` açılmaz. Bu öneri mevcut koda eklenmiş bir özellik değildir.

## Test kanıtları ve son durum

| Kanıt | Son tamamlanmış sonuç |
| --- | --- |
| `oauth-verifier.service.spec.ts` + `oauth.service.spec.ts` | 41/41 PASS. Sentetik RSA-2048 Apple JWT; değiştirilmiş imza, alg, issuer, audience, süre, nonce, e-posta doğrulaması, state tüketimi ve eşzamanlı callback sınanır. Google `id_token` daraltmasından sonra tekrar geçti. |
| `test/oauth.integration-spec.ts` | 11/11 PASS; son 93 testlik tam HTTP koşusunda da geçti. Yeni veli/Free, aynı subject, öğretmen/admin e-postasına bağlamama, gerçek bearer, state/nonce TTL, eşzamanlı callback, hatalı token, kapalı hesap ve Apple JWKS doğrulaması kapsandı. Google `response_type=id_token` beklentisi dahil. |
| `oauth-server.test.ts` + `adult-api-client.test.ts` | 20/20 PASS. HttpOnly/SameSite cookie, CSRF/state, gövde sınırı, şifreli Apple aktarımı/tamper/expiry, yerel JWT'nin URL'de taşınmaması, RAM snapshot ve geç gelen logout/401 yarışları sınandı. |
| API final birim kontrolü | 385/385 PASS, 35 suite. |
| API final izole HTTP kontrolü | 93/93 PASS, 9 suite; 56,746 saniye. |
| Web toplam kontrol noktası | 104/104 PASS; web typecheck PASS. |
| Tip/lint | API typecheck ve ilgili API/web test dosyalarında Biome PASS kontrol noktaları mevcut. |

**Final doğrulama:** Önceki PostgreSQL `CONNECT_TIMEOUT` / API health `503` engeli son IPv4 (`127.0.0.1`) koşusunda kalktı. `pnpm --filter @linooks/api test:integration --testTimeout=90000` ile tam HTTP paketi 93/93, 9/9 suite geçti; Google `id_token` daraltması sonrası HTTP doğrulaması tamamlandı. Yük altındaki ilk 30 saniyelik hook süresi yerine bu yerel kabul koşusunda 90 saniyelik test bütçesi kullanıldı. Güncel yerel API readiness kanıtı [runtime raporundadır](week5-runtime.md). Bu yerel başarı canlı Google/Apple sağlayıcı kabulü yerine geçmez.

Tekrar komutları:

```sh
pnpm --filter @linooks/api exec jest --runInBand --runTestsByPath src/modules/auth/oauth-verifier.service.spec.ts src/modules/auth/oauth.service.spec.ts
pnpm --filter @linooks/api test:integration --testPathPattern=oauth.integration-spec --testTimeout=90000
pnpm --filter @linooks/web exec tsx --test src/lib/oauth-server.test.ts src/lib/adult-api-client.test.ts
pnpm --filter @linooks/api typecheck
pnpm --filter @linooks/web typecheck
```

İzole HTTP çalıştırıcısı geçici PostgreSQL veritabanı, Redis DB 15 ve benzersiz kuyruk prefix'i kullanır; test verileri sentetiktir. Gerçek Google/Apple hesapları, çocuk verisi veya ödeme verisi testlere dahil değildir. Canlı sağlayıcı ve native tarayıcı kabul kanıtı ayrıca tamamlanmalıdır.
