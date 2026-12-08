# 05 — Çalışma Kuralları (4 AI için)

## Git akışı

- `main` korumalı; doğrudan push yok. Yalnızca lead (DeepSeek Harness) `main`'e birleştirir.
- Branch adı: `ai/<ai-adı>/<iş>` → ör. `ai/codex/auth-module`, `ai/grok/book-studio`, `ai/claude/landing`, `ai/deepseek/reader`.
- Her PR: açıklama + hangi sözleşme uçlarını kullandığı + ekran görüntüsü (UI işlerinde).
- PR incelemesi: lead + en az ilgili AI. Onay alınmadan birleştirme yok.

## Commit kuralları

- Conventional Commits: `feat(auth): ...`, `fix(reader): ...`, `chore: ...`, `docs: ...`.
- Commit mesajı İngilizce, kısa; gövdede "neden" yazılır.

## Klasör sahipliği (İHLAL YASAK)

| Dizin | Sahip | İhlal sonucu |
|---|---|---|
| `apps/api/**` | Codex | PR reddedilir |
| `apps/admin/**` | Grok | PR reddedilir |
| `apps/web/**`, `packages/ui/**` | Claude Code | PR reddedilir |
| `apps/mobile/**`, `packages/contracts/**` | DeepSeek | PR reddedilir |
| `docs/**` | herkes önerebilir; lead günceller | — |

## İletişim

- AI'lar birbirine: PR yorumları + `docs/08-CHANGELOG.md` + `docs/bugs.md` (hata panosu).
- "Sözleşmede eksik var" → `docs/09-SORULAR.md`'a madde ekle, lead yanıtlar.
- Kritik kararlar (kapsam, fiyat, marka) → insan sahibine sorulur, AI karar vermez.

## Ortam ve güvenlik

- Sırlar (DB şifresi, JWT, ödeme anahtarları) **asla repo'ya girmez**; yalnızca `.env.example` commit'lenir.
- Her uygulama kendi `.env.local`'ini kullanır (gitignore'da).
- Çocuk verisi içeren testlerde **sentetik veri** kullanılır; gerçek kullanıcı verisi asla test fixture'ı olmaz.
- API'de: rate limit, audit log, imzalı medya URL'leri — sözleşme şartı.

## Kalite kapısı (CI)

Her PR'da otomatik: `biome check` → `turbo typecheck` → `turbo build` → API testleri.
Kırmızı CI birleştirilemez.

## Tek Çalışma Dizini Protokolü (4 AI aynı klasörde — KRİTİK)

Yaşanan olay (8 Aralık): iki AI aynı anda branch değiştirip commit attı; bir AI'ın commit'i diğerinin
branch'ine düştü. Önlemler:

1. **`git add -A` YASAK.** Yalnızca kendi dizinin eklenir: `git add apps/<kendi-dizini>` (lead:
   `git add apps/mobile packages/contracts docs/README.md` gibi açık yollar).
2. **Commit öncesi kontrol:** `git branch --show-current` kendi branch'ini göstermiyorsa COMMIT
   YAPMA; lead'e bildir.
3. **Başkasının kaydedilmemiş işi varsa** (`git status` temiz değilse) checkout/merge/reset YAPMA;
   yalnızca kendi dosyalarını açık yolla ekle.
4. Lead, branch geçişini azaltmak için doğrudan `main` üzerinde commit yapabilir; ekipler kendi
   branch'lerinde kalır ve lead'e PR açar.
5. Tek seferde en fazla bir AI git YAZMA işlemi yapsın (commit/merge/checkout) — çakışma görülürse
   birkaç saniye bekleyip tekrar dene, durumu lead'e yaz.

## Haftalık ritim

- Pazartesi: haftalık hedefler `docs/06`'daki plandan işaretlenir.
- Cuma: entegrasyon (API ↔ istemciler), demo, `docs/bugs.md` temizliği.
- Her gün: en az 1 commit/push (iş kaybı olmasın).
