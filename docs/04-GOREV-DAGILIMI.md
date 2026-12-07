# 04 — Görev Dağılımı (4 AI × 4 Ekip)

## Sahiplik haritası

| AI | Sahibi olduğu dizin | Görev | "Bitti" tanımı |
|---|---|---|---|
| **Codex** | `apps/api` + **`apps/web` + `packages/ui` (devraldı)** | NestJS API, DB migration'ları, kimlik/roller, iş kuralları (coin, quiz, abonelik), kuyruklar, testler; **Claude limitine takıldığı için web + ui görevleri de Codex'te (docs/14)** | Tüm uçlar sözleşmeye uygun + testler geçiyor; web: ana site + paneller tam |
| **Grok** | `apps/admin` | Book Studio (5 adımlı sihirbaz), araçlar (dil/seviye/yazar/kategori), kurum/plan/kupon yönetimi, wallet ekranı | İçerik ekibi kitap yükleyebiliyor; tüm admin ekranları API'ye bağlı |
| **Claude Code** | ~~`apps/web` + `packages/ui`~~ → **devir: Codex** | Hafta 1 web işleri tamamlandı (ana site portu, i18n, ui paketi) — limit nedeniyle durdu | Hafta 1 çıktıları main'de |
| **DeepSeek Harness (lead)** | `apps/mobile` + `packages/contracts` | Mobil (Expo: öğrenci + veli, tablet uyumlu), Zod sözleşmeleri, entegrasyon, güvenlik/QA, son birleştirme | Uygulama mağaza adayı durumda; tüm ekranlar sözleşmeyle uyumlu |

## Alt-ekip kuralı

- Her AI kendi alt-ajanlarını (subagent) kurabilir; alt-ajanlar **yalnızca sahibi oldukları dizin** üzerinde çalışır.
- Başka dizine dokunmak yasak → gerekirse PR açılır, sahibi AI birleştirir.
- `packages/contracts` yalnızca lead tarafından değiştirilir.

## Modül ↔ sahip eşlemesi (backend modülleri Codex'e)

`auth, users/kids, schools/classes, books/pages/media, reading, quizzes, gamification,
assignments, messages/notifications, reports, subscriptions/payments, admin, health.`

## Bağımlılık akışı

```
contracts (lead) ──► api (Codex) ──► admin (Grok)
                            │
                            ├──► web (Claude)
                            └──► mobile (DeepSeek)
```

- Admin/web/mobil **sözleşmeye göre** çalışır; API hazır olmasa bile mock ile ilerleyebilir
  (her uygulamada `mock` klasörü — ör. `apps/web/src/mocks`).
- API hazır olan uçlar haftalık entegrasyonda bağlanır.
