# 13 — AI Promptlarına EK TALİMATLAR (yeni girdiler)

`docs/11` içindeki başlangıç promptlarından SONRA, ilgili AI'a bu ek metni yapıştırın.

---

## EK → CODEX (apps/api)

```
EK TALİMAT (sözleşme 0.2.0):
1. Auth modülüne EKLE (Hafta 1-2):
   - POST /auth/register — EmailRegisterRequest (e-posta + şifre + ad + locale) → LoginResponse;
     yeni hesap otomatik FREE plan (freemium)
   - POST /auth/oauth/{provider} — google|apple: idToken doğrula (Google: OAuth2 tokeninfo;
     Apple: Apple kimlik doğrulama — jwks), hesap yoksa oluştur, LoginResponse dön
   - GET /auth/oauth/{provider}/url — OAuthUrlRequest → OAuthUrlResponse (web yönlendirme)
2. Abonelik (Hafta 7, MOCK):
   - GET /subscriptions/upgrade-options → UpgradeOptions (mevcut plan + satın alınabilir planlar +
     deneme bilgisi) — Free → Premium yükseltme ekranının verisi
   - Plan kapıları: premium içerik erişim kontrolü sunucuda (guard)
3. Tipler: packages/contracts (EmailRegisterRequest, OAuthLoginRequest, UpgradeOptions,
   SubscriptionTier artık "free" içerir) — sözleşmeyi DEĞİŞTİRME, import et.
```

---

## EK → GROK (apps/admin)

```
EK TALİMAT (sözleşme 0.2.0):
1. Avatarlar: assets/avatars/free (3 dosya) ve assets/avatars/paid (13 dosya) listesi
   packages/ui/src/mascot.ts içinde (freeAvatarFiles, paidAvatarFiles). Store item yönetimi
   ekranlarında bu setleri göster; paid avatarlar premium/coin ile satılır.
2. Plan yönetimi: Plan.tier artık "free" içerebilir — plan listesinde Free plan görünür,
   satın alınabilir planlar (individual/class/school) ayrı işaretlenir.
3. Ödeme/Wallet: Hafta 7 MOCK — FinansLine en sona ertelendi.
```

---

## EK → CLAUDE CODE (apps/web + packages/ui)

```
EK TALİMAT (sözleşme 0.2.0):
1. Maskot: GERÇEK dosyalar geldi — apps/web/public/home/mascot/ içinde:
   "Linooks Maskot.png", "LN_1.png", "LN2.png", "Ln3.png". Ana site portunda bu görselleri
   kullan (mevcut owl-*.webp yerine). packages/ui/src/mascot.ts güncel dosya kaydını içerir.
2. Dil dosyaları: apps/web/locales/{en,ru,ky}.json (1013 anahtar, w1..w1013) + meta.json
   (hangi anahtar hangi ekranda). i18n altyapısını BU dosyalara bağla; {placeholder} biçimleri
   birebir korunur. Yeni metin = yeni anahtar (docs/08 sürümleme).
3. Giriş ekranları (öğrenci/veli): 3 seçenek — Google ile devam, Apple ile devam,
   E-posta ile hesap oluştur (Feri ile aynı). Uçlar: POST /auth/oauth/{provider},
   POST /auth/register (docs/02 kimlik bölümü).
4. Freemium: /pricing sayfasında Free → Premium yükseltme akışı (UpgradeOptions verisiyle).
```

---

## EK → DEEPSEEK (apps/mobile — kendi görev notum)

```
Mobil ek görevler (0.2.0):
- apps/mobile/locales/ky.json + ru.json → i18next entegrasyonu (en = kod içi varsayılan)
- assets/avatars/free|paid → apps/mobile/assets/avatars/ kopyala; profil seçimi (free) +
  mağaza (paid)
- apps/mobile/app.json icon → assets/icon/linooks-icon-app.png
- Giriş ekranı: Google/Apple/E-posta seçenekleri (OAuthLoginRequest, EmailRegisterRequest)
- Abonelik ekranı: UpgradeOptions ile Free→Premium (IAP mock, FinansLine en sonda)
```
