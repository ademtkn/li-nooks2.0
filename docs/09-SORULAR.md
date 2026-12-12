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


## Açık — öğrenci web için sözleşme/API soruları (Claude, 12 Aralık 2026; lead yanıtlar)

Kaynak: `docs/24` referansı ile `packages/contracts` + `apps/api` karşılaştırması. Web her biri için aşağıdaki
geçici davranışı uyguladı; karar gelince değiştirilecek.

| # | Soru | Bugünkü durum | Web'in geçici davranışı |
|---|---|---|---|
| 10 | **Favori kitaplar** (UI-18) için tip/uç yok | `docs/02`'de ve `contracts`'ta karşılığı yok | Cihazda (tarayıcı belleği), çocuk profiline göre ayrı saklanır. Öneri: `GET/PUT/DELETE /kids/{id}/favorites` |
| 11 | **İndirilenler** sekmesi web'de anlamlı mı? | Çevrimdışı indirme yalnız mobil kavramı | Boş durum + "web'de yok" açıklaması; dış bağlantı yok |
| 12 | **Çocuk ödevleri** (UI-20): `GET /assignments` | `apps/api`'de ödev modülü **yok**. `Assignment.status/progress` çocuk mu sınıf mı bazlı belli değil | Demo modda sahte veri; bağlı modda "henüz bağlı değil" durumu (sahte veri gösterilmez) |
| 13 | **Rozetler** (UI-14/15): `GET /kids/{id}/badges` | API'de **yok**. `Badge` içinde eşik/koşul ("Requirement") ve kazanılmamış rozet kataloğu yok; "Quiz Master" kuralı bilinmiyor | Demo modda 5/10/20/50/100 sayfa + Quiz Master (**5 test** — geçici eşik); bağlı modda yalnız `badgesEarned` sayısı |
| 14 | **Okuma istatistiği** tanımları (UI-13) | "Hours Read" ve "Pages Flipped" hesabı tanımsız; `KidReadingStats.daily` penceresi belirsiz; `ReadingLog`'da `pageCount`/son sayfa yok | Hours = `daily.minutesRead` toplamı; ilerleme yüzdesi yalnız tamamlanan kitaplar için (100%), diğerleri "Okunuyor" |
| 15 | `/kids/{id}/logs` ve `/stats` `@Roles("parent")` | Çocuk bağlamıyla (X-Kid-Id) çağrılabilir mi? | Veli oturumu + seçili çocuk kimliği ile çağrılıyor |
| 16 | **Ayarlar** (UI-22): Help / Mailbox / Check Update | Sözleşmede yok | Yalnız Dil (EN/RU/KY) + Hakkında |
| 17 | **Rozet kutlaması** (UI-05–08) | Okuyucu bitişindeki `newBadges` ile tetiklenmeli | Web'de **bağlanmadı**; rozet ayrıntı penceresi (UI-15) hazır |
| 18 | Yeni KY/RU öğrenci metinleri | `apps/web/src/lib/student-copy.ts` (78 anahtar) | Yerli konuşur gözden geçirmesi gerekiyor |
