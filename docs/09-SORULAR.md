# 09 — Açık Sorular (KARARLANAN)

| # | Soru | Karar (7 Aralık 2026) |
|---|---|---|
| 1 | Mağaza kimliği | ✅ Yeni: `com.li-nooks.app` (iOS + Android) — tek değişim noktası `apps/mobile/app.json` |
| 2 | API alan adı | ✅ `api.li-nooks.com` (ana) + `api.li-nooks.kg` (takma ad) |
| 3 | Admin alan adı | ✅ `admin.li-nooks.kg` |
| 4 | Mobil teknoloji | ✅ Expo / React Native (tek dil TypeScript — 4 AI paralelliği için) |
| 5 | Web ödeme | ✅ FinansLine (uzlaşma: Bakai Bank); mobil: Apple IAP + Google Play Billing. **Erteleme:** bağlantı en sona (MVP sonrası) — mock ile geliştirme |
| 6 | Giriş/kayıt seçenekleri | ✅ Feri ile aynı: **Google ile devam · Apple ile devam · E-posta ile hesap oluştur** (uçlar: docs/02 kimlik bölümü) |
| 7 | Abonelik modeli | ✅ **Freemium:** kayıt = Free plan; web/mobilden Premium'a yükseltme (docs/02 "Freemium akışı") |
| 8 | Maskot ve avatarlar | ✅ Teslim alındı: 4 maskot PNG + 3 ücretsiz + 13 premium avatar + uygulama ikonu → `assets/` + `apps/web/public/home/mascot/` (envanter: docs/12) |
| 9 | Dil dosyaları | ✅ Mobil: `apps/mobile/locales/ky.json + ru.json` (iç içe anahtarlar); Web: xlsx → `apps/web/locales/{en,ru,ky,meta}.json` (1013 anahtar) |
