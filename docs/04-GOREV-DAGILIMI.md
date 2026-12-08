# 04 — Görev Dağılımı (4 AI × 4 Ekip)

## Sahiplik haritası

| AI | Sahibi olduğu dizin | Görev | "Bitti" tanımı |
|---|---|---|---|
| **Codex** | `apps/api` + `apps/web` + `apps/admin` + `packages/ui` | **Tasarımın tamamı** (web: landing/auth/öğrenci/okuyucu/quiz/öğretmen/kurum/admin; mobil: tasarım şartı) + Web/Admin kodlama + API | Yeni tasarımla tüm ekranlar gezilebilir; mobil şart teslim; typecheck/test yeşil |
| **Grok** | — (kod yok) | **Test/QA:** admin + web fonksiyonel/UI testleri; bulgu kaydı (docs/19, docs/bugs.md) | ≥25 senaryo + özet rapor; kritik bulgular bildirildi |
| **DeepSeek Harness (lead)** | `apps/mobile` + `packages/contracts` | Mobil kod (Codex tasarımıyla), sözleşme, entegrasyon testleri, **final QA ve onay** | Mağaza adayı uygulama; final QA raporu onaylı |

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
