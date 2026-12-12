# 28 — Kurulum Kılavuzu: GitHub, OAuth, TestFlight

Üç engeli sırayla çözün. Toplam süre ~40-60 dk (Apple onayı hariç). Her adımın sonunda
"kontrol" komutu var; takılırsanız bana yazın.

---

## 1) GitHub faturalama kilidi (10 dk)

**Belirti:** Actions çalışmıyor: "The job was not started because your account is locked due to a billing issue."

1. Tarayıcıda → https://github.com/settings/billing
   (Giriş yaptığınız hesap: `ademtkn` — kişisel hesap mı, organizasyon mu kontrol edin.)
2. **Payment information** → kart bilgisini ekleyin veya güncelleyin.
3. **Plans and usage** → bekleyen fatura/ödeme varsa **Pay** / **Update payment method**.
4. Faturalama çözülünce Actions otomatik açılır.
5. Kontrol: https://github.com/ademtkn/li-nooks2.0/actions → yeni bir **Run workflow**
   (veya bir push) → yeşil olmalı.
6. Bana yazın: "GitHub billing çözüldü" → CI'yı ben tetikleyip yeşil koşuyu doğrularım.

> Ücretsiz plan yeterli (Actions dakikaları). Ödeme yöntemi eklemek yeterli olabilir.

---

## 2) Google ile giriş (Google Cloud OAuth) (20 dk)

Kodumuz **ID token** doğruluyor; sadece **Client ID** gerekiyor (secret gerekmez).

1. https://console.cloud.google.com → üstten proje seç → **New project** → ad: `li-nooks` → Create.
2. **APIs & Services → OAuth consent screen**
   - User type: **External** → Create
   - App name: `Li-Nooks`, User support email: kendi e-postanız, Developer contact: aynı
   - Scopes: `.../auth/userinfo.email`, `.../auth/userinfo.profile`, `openid` (Add or remove)
   - Test users: **Add users** → kendi Gmail adresinizi ekleyin (uygulama "Testing" modunda
     yalnız test kullanıcıları giriş yapabilir)
   - Save
3. **APIs & Services → Credentials → Create credentials → OAuth client ID**
   - Application type: **Web application**
   - Name: `Li-Nooks Web`
   - **Authorized JavaScript origins:** `http://localhost:3000`, `https://www.li-nooks.com`
   - **Authorized redirect URIs:**
     - `http://localhost:3000/oauth/callback?provider=google`
     - `https://www.li-nooks.com/oauth/callback?provider=google`
   - Create → ekranda çıkan **Client ID**'yi kopyalayın (`...apps.googleusercontent.com`)
4. Aynı ekrandan **Create credentials → OAuth client ID → iOS** (bundle ID: `com.li-nooks.app`)
   ve **Android** (package: `com.li-nooks.app`, SHA-1: Expo/EAS'ten alınacak) oluşturun —
   bunlar native Google girişi için; şimdilik opsiyonel.
5. Değeri yazın:
   - `apps/api/.env` dosyasına: `GOOGLE_CLIENT_ID=<kopyaladığınız ID>`
   - `OAUTH_REDIRECT_URIS` satırına: `http://localhost:3000/oauth/callback?provider=google,https://www.li-nooks.com/oauth/callback?provider=google`
     (tırnak yok, virgülle ayrık)
6. API'yi yeniden başlatın ve kontrol edin:
   ```bash
   curl -s "http://localhost:3001/api/v1/auth/oauth/google/url?redirectUri=http://localhost:3000/oauth/callback%3Fprovider%3Dgoogle"
   ```
   Beklenen: `{"url":"https://accounts.google.com/o/oauth2/v2/auth?..."}` — 503 değil.
7. Test: web'de /login → "Google ile devam" → Google hesabınızla girin → uygulamaya dönmeli.

---

## 3) Apple ile giriş + TestFlight (Apple Developer) (30 dk + onay)

Apple ile giriş ve TestFlight **aynı Apple Developer Program üyeliğini** kullanır (99 $/yıl).

1. **Üyelik:** https://developer.apple.com/programs/enroll/ → Apple ID ile giriş → bireysel/şirket
   seçin → 99 $ ödeyin. Onay genelde 24-48 saat (bazen anında).
2. **App Store Connect:** https://appstoreconnect.apple.com → **Apps → + → New App**
   - Platform: iOS, Name: `Li-Nooks`, Bundle ID: `com.li-nooks.app` (yeni oluşturun), SKU: `linooks`
3. **Sign in with Apple (Services ID):** https://developer.apple.com/account/resources/identifiers
   - **App IDs → +** → App: `com.li-nooks.app` → Capabilities: **Sign In with Apple** işaretle → Continue → Register
   - **Identifiers → + → Services IDs** → Identifier: `com.li-nooks.app.web` (bu bizim
     `APPLE_CLIENT_ID` değerimiz) → Continue → Register
   - Services ID'ye tıklayın → **Sign In with Apple** → Configure:
     - Primary App ID: `com.li-nooks.app`
     - **Return URLs:** `https://www.li-nooks.com/api/oauth/apple/callback`
       (localhost kabul edilmez; test için tünel/HTTPS gerekir)
     - Save → Continue → Save
4. Değeri yazın:
   - `apps/api/.env` → `APPLE_CLIENT_ID=com.li-nooks.app.web`
   - `OAUTH_REDIRECT_URIS` sonuna `https://www.li-nooks.com/api/oauth/apple/callback` ekleyin
5. TestFlight derlemesi (**EAS**):
   ```bash
   cd apps/mobile
   npx eas login                      # Expo hesabınız (ücretsiz)
   npx eas build:configure            # eas.json üretir (proje sahibi: Codex)
   npx eas build -p ios --profile preview
   #   → Apple ID + şifre + 2FA ister (App Store Connect hesabı)
   #   → İmza sertifikalarını EAS otomatik oluşturur
   npx eas submit -p ios --profile production   # App Store Connect'e yükler
   ```
   Yükleme sonrası App Store Connect → **TestFlight** sekmesinde derleme görünür (10-30 dk işlem).
   Kendinizi **Internal Testing** grubuna ekleyip iPhone'daki **TestFlight** uygulamasından kurun.

> Not: `eas.json` henüz yok — Codex Hafta 7'de oluşturacak. Apple üyeliğiniz onaylanınca
> `eas build` sırasında Apple ID girişini siz yapmalısınız (2FA).

---

## 4) Bittiğinde bana şunları söyleyin

| # | Söylenecek | Ben ne yapacağım |
|---|---|---|
| 1 | "GitHub billing çözüldü" | CI'yı tetikler, yeşil koşuyu doğrularım |
| 2 | "Google Client ID: ...apps.googleusercontent.com" | `.env`'e işler, OAuth uçtan uca test ederim |
| 3 | "Apple üyeliği onaylandı + Services ID: com.li-nooks.app.web" | Apple girişini yapılandırır, TestFlight adımlarını yürütürüm |
| 4 | "Apple Developer onaylandı" | EAS build + submit talimatını netleştirir, Codex'e build görevi veririm |

**Güvenlik:** Bu değerler gizli değildir (Client ID'ler). Ekran görüntüsü paylaşırken
Apple şifrenizi/2FA kodunuzu kapatın. `.p8` anahtarı bu akışta gerekmiyor.
