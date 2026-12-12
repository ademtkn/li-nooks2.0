# 16 — İlerleme Takibi ve Görsel İnceleme Rehberi

**Amaç:** Sahip (insan) çalışmayı her an görebilsin; biten/eksik işler tek yerden takip edilsin.

## 1.5) Test giriş bilgileri (şu anki mock aşaması)

| Uygulama | Kullanıcı adı | Parola | Not |
|---|---|---|---|
| **Admin** (http://localhost:8081/login) | `admin` | `linooks-admin` | + 2FA doğrulama kodu: `246810` |
| **Web öğretmen** (/login) | herhangi bir şey | herhangi (min 8 karakter) | Mock: kabul eder → /dashboard |
| **Web kurum** (/login-deputy) | herhangi bir şey | herhangi (min 8 karakter) | Mock: kabul eder → /deputy-dashboard |
| **Web öğrenci** (/kid) | herhangi bir şey | herhangi (min 8 karakter) | Mock → /kid/home |
| **Mobil çocuk PIN'i** | — | `1111` | Profil kartına dokun → PIN ekranı |
| **API** (/auth/register) | yeni e-posta + parola | kendiniz belirlersiniz | Gerçek kayıt çalışıyor (PostgreSQL açıksa) |

> Bu bilgiler mock dönemine özeldir; API bağlanınca gerçek hesaplara geçilir.

## 1) Uygulamaları nasıl görürüm?

| Uygulama | Adres / Komut | Not |
|---|---|---|
| **Web (ana site + öğrenci + paneller)** | http://localhost:3000 | `/` ana site · `/kid` öğrenci · `/pricing` yükseltme · `/login` öğretmen · `/login-deputy` kurum |
| **Admin (Book Studio)** | http://localhost:8081 → `/login` | Mock giriş: herhangi kullanıcı/şifre |
| **API (NestJS)** | http://localhost:3001/api/v1/health | Swagger/OpenAPI: `packages/contracts/openapi.json` |
| **Mobil (Expo)** | Metro: http://localhost:8082 — Expo Go'da: `exp://192.168.0.121:8082` | Aynı Wi-Fi'da Expo Go uygulamasını açıp URL'yi gir veya kendi terminalinde `pnpm --filter @linooks/mobile start` çalıştırıp QR okut |

**Sunucuları kendin başlatmak için:**
```bash
pnpm --filter @linooks/web dev           # web → http://localhost:3000
pnpm --filter @linooks/admin dev         # admin → http://localhost:8081
pnpm --filter @linooks/mobile start      # mobil (Expo)
# API için: apps/api/docker-compose.dev.yml (PostgreSQL+Redis) →
pnpm --filter @linooks/api start:dev     # → http://localhost:3001
```

## 2) Durum panosu (12 Aralık 2026 — ayrıntı ve engeller: `docs/26-SPRINT.md`)

### ✅ main'de (birleştirildi, kararlı — sözleşme 0.3.0)
- **Sözleşme:** Zod paketi (auth/kitap/quiz/coin/abonelik/rapor), OpenAPI, veri modeli, varlıklar
- **API (Codex H1):** auth modülü (login/register/oauth/refresh/me), hata filtresi, guard'lar, audit — 128 test ✅
- **Admin (Grok H1-H2):** shell + Book Studio adım 1-2 (sürükle-bırak sayfa sıralama, taslak, doğrulama) + kütüphane filtre/arama + store-items ✅
- **Web (Claude H1 + Codex H2):** ana site portu, i18n (1013 anahtar), çocuk okuyucu akışı, öğretmen/kurum panoları, kayıt + yükseltme akışları — QA raporu + ekran görüntüleri ✅
- **Mobil (DeepSeek H1-H2):** tema, i18n, splash/dil/giriş (Google/Apple/E-posta), PIN, kitap detayı, okuyucu çekirdeği ✅

**Ekran görüntüleri:** `apps/web/qa/screenshots/` — home, book-detail, reader (mobil+masaüstü), teacher/school dashboard, premium, signup.

### 🎯 Güncel roller (12 Aralık — Claude PM)
- **PM + web:** Claude (plan/PR/docs + apps/web)
- **Ana geliştirici:** Codex (api + admin + mobile)
- **Test:** Grok (mobil web/admin/API) + DeepSeek (entegrasyon)
- **Son test ve onay:** DeepSeek
- **Tasarım referansı:** `docs/24` + `docs/design-ref/` (22 ekran UI-01…22)

### ✅ Hafta 5 (11 Aralık) birleştirildi
- API: OAuth, abonelik, raporlar, TTS (385 test / 35 suite, 93 HTTP integration)
- Web: sağlayıcı girişi + fiyatlandırma + kapsamlı raporlar
- Admin: TTS kuyruğu + güvenli bağımsız formlar
- Kalite: typecheck 5/5 · api 385 · web 110 · admin 39 · API health 200

### ⏭️ Hafta 6 (12–18 Aralık) — ayrıntı: `docs/26-SPRINT.md`

| Alan | Sahibi | Durum (12 Aralık) |
|---|---|---|
| Web — öğrenci alanı yeni tasarım (UI-09…UI-20), kitaplık, ödevler, profil/rozet | Claude | ✅ Kodlandı, yerelde doğrulandı (`ai/claude/student-web`, push + PR bekliyor). Eksik: rozet kutlaması (UI-05–08), avatar özelleştirme (UI-17), Help/Mailbox/Update (UI-22). Öğretmen/kurum ekranları `main` ile piksel birebir aynı |
| Mobil — UI-01…UI-22 | Codex | ❓ Veri yok (son mobil commit 9 Aralık) |
| API / Admin — CI yeşil, OAuth ayar notları, TTS/store rötuşu | Codex | 🟡 Kısmen |
| Test — `docs/19` + UI karşılaştırması | Grok | 🔴 `docs/19` depoda yok |
| Entegrasyon testi + `docs/20-FINAL-QA.md` | DeepSeek (lead) | ❓ Veri yok |
| **CI** | — | 🔴 GitHub faturalama kilidi + `biome` 913 hata (docs/26 E-01, E-03). Kilit dosyası düzeltmesi hazır (`ai/claude/fix-lockfile`) |

**Güncel görseller (main):** [çocuk alanı mobil](../apps/web/qa/screenshots/design-v2/after_kid_mobile.png) ·
[çocuk alanı masaüstü](../apps/web/qa/screenshots/design-v2/after_kid_desktop.png) ·
[okuyucu](../apps/web/qa/screenshots/design-v2/after_reader_desktop.png) ·
[öğretmen](../apps/web/qa/screenshots/design-v2/after_teacher_desktop.png) ·
[kurum](../apps/web/qa/screenshots/design-v2/after_school_desktop.png) ·
[ödeme taslağı](../apps/web/qa/screenshots/week5/after_checkout_stub.png) ·
[öğretmen raporu](../apps/web/qa/screenshots/week5/after_teacher_api_report.png).
**Hedef görünüm:** [UI-09 ana sayfa](design-ref/pdf/page-11.png) · [UI-13 profil](design-ref/pdf/page-15.png) ·
[UI-14 rozetler](design-ref/pdf/page-16.png) · [UI-18 kitaplık](design-ref/pdf/page-20.png) ·
[UI-20 ödevler](design-ref/pdf/page-22.png).

## 3) Bitmiş işleri nasıl takip ederim?

1. **Git = tek doğru kaynak:** `git log --oneline --all --graph` — her commit işin kanıtı.
   Commit kuralı: `feat(scope): …` → neyin bittiği mesajdan okunur.
2. **Changelog:** `docs/08-CHANGELOG.md` — sürüm sürüm kararlar + teslimatlar.
3. **Hata panosu:** `docs/bugs.md` — açık sorunlar ve sahibi.
4. **Bu pano:** her hafta lead günceller (durum tablosu yukarıda).
5. **Kalite kapısı (her birleştirmede çalışır):**
   ```bash
   for f in contracts api web admin mobile; do pnpm --filter @linooks/$f typecheck; done
   pnpm --filter @linooks/api test
   ```
6. **Haftalık demo ritüeli (Cuma):** lead birleştirir → sahip 3 tarayıcı sekmesi açar
   (web, admin, mobil) → ekran ekran gezer → bulgular `docs/bugs.md`'a düşer → ertesi hafta planlanır.

## 4) "Bitti" ne demek? (ekip başına)

- **Codex (api):** uçlar sözleşmeye uygun + testler yeşil + `curl` ile denenebilir
- **Codex (web):** ekran mock ile gezilebilir + typecheck yeşil + PR açık
- **Grok (admin):** akış eğitimsiz kullanılabilir + typecheck yeşil + PR açık
- **DeepSeek (mobil):** ekranlar Expo'da açılır + typecheck yeşil + PR/merge

## 5) Şu an ne açık? (hızlı kontrol)

```bash
# Çalışan sunucular
curl -s -o /dev/null -w "web:%{http_code} " http://localhost:3000
curl -s -o /dev/null -w "admin:%{http_code} " http://localhost:8081
curl -s -o /dev/null -w "api:%{http_code}\n" http://localhost:3001/api/v1/health
# Git durumu
git log --oneline main -5
git branch -v
```
