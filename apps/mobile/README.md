# @linooks/mobile — Expo / React Native (Sahip: DeepSeek Harness + alt-ekibi)

iOS + Android + tablet uyumlu öğrenci/veli uygulaması.
**Ekran şartnamesi:** `planlama/Li-Nooks_Mobil_Ekran_Tasarimi.md` — tüm ekranlar (S-*, P-*, Q-*)
birebir bu dokümana göre yapılır.

## Rota haritası (expo-router, şartname ile aynı kimlikler)

```
app/
  index.tsx               # S-00 Splash
  lang.tsx                # S-00b Dil seçimi
  login.tsx               # S-01 Giriş / profil seçimi + PIN
  join-class.tsx          # S-50 Sınıfa katıl
  (kid)/
    home.tsx              # S-10 Anasayfa
    explore.tsx           # S-12 Keşfet / Reading Room
    search.tsx            # S-13 Arama
    book/[id].tsx         # S-14 Kitap detay
    reader/[id].tsx       # S-15 / S-15t Okuyucu (telefon + tablet çift sayfa)
    store.tsx             # S-20 Mağaza
    messages.tsx          # S-30 Mesajlar
    profile.tsx           # S-40 Profil
    quiz/[id].tsx         # Q-01..Q-03 Quiz akışı
  (parent)/
    gate.tsx              # S-90 Ebeveyn kapısı
    home.tsx              # P-10 Veli ana ekranı
    kid/[id].tsx          # P-12 Çocuk ilerleme
    record/[bookId].tsx   # P-20..P-23 Ses kaydı akışı
    limits.tsx            # P-30 Süre sınırı
    subscription.tsx      # P-40 Abonelik
    settings.tsx          # P-50 Ayarlar
```

## Teknik kurallar
- Durum: Zustand (oturum/kid) + TanStack Query (sunucu verisi).
- Ses/vurgu: `expo-av` çalma + sözleşmedeki `HighlightMark[]` verisi ile karaoke vurgu.
- Offline: AsyncStorage (indeks, ilerleme, PIN hash) + indirilen medya; senkron kuyruğu bağlantı gelince.
- Tablet: ≥600dp NavigationRail, yatay okuyucuda çift sayfa (`S-15t`) — `useWindowDimensions` breakpoint'leri şartname §7 tablosuyla aynı.
- Erişilebilirlik: şartname §9 kuralları zorunlu.
- Çocuk güvenliği: dış link/reklam/paylaşım yok; ödeme ve ayarlar Ebeveyn Kapısı arkasında.
- API hazır olana kadar `src/mocks/`; tipler `@linooks/contracts`'tan.

## Not (kararlar — docs/09)
- Mağaza kimliği: **yeni** — `com.li-nooks.app` (iOS + Android); `app.json` tek değişim noktası.
- Ödeme: mobil taraf **Apple IAP + Google Play Billing** (mock — FinansLine web'de, en sona ertelendi).
- Giriş: Google · Apple · E-posta (Feri ile aynı) — `OAuthLoginRequest`, `EmailRegisterRequest`.
- Freemium: kayıt = Free; `UpgradeOptions` ile yükseltme ekranı.
- Varlıklar: `assets/avatars/free|paid` → `src/assets/avatars/`; `assets/icon/linooks-icon-app.png`
  → app.json icon; maskot → `src/assets/mascot/` (docs/12).
- Dil: `locales/ky.json` + `ru.json` (iç içe anahtarlar) → i18next; en = kod içi varsayılan (docs/12).
