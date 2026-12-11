# 04 — Görev Dağılımı (4 AI × 4 Ekip)

## Sahiplik haritası

| AI | Sahibi olduğu dizin | Görev | "Bitti" tanımı |
|---|---|---|---|
| **Claude** | `apps/web` | **Proje Yöneticisi** (plan/PR/docs/Cuma raporu) + web kodlama (yeni tasarım) | Sprint panosu güncel; web referans tasarımda; testler yeşil |
| **Codex** | `apps/api` + `apps/admin` + `apps/mobile` | Ana geliştirici: API, admin, **mobil uygulama (UI-01…22 referansı)** | Mobil referansa benziyor; CI yeşil; akışlar çalışıyor |
| **Grok** | — (kod yok) | Test/QA: mobil web + admin + API bağlantı testleri, regresyon, bulgu kaydı | Bulgular docs/bugs.md'de; haftalık özet |
| **DeepSeek Harness (lead)** | `packages/contracts` | Test lideri + entegrasyon testleri + **final QA ve onay** | `docs/20-FINAL-QA.md` onaylı |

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
