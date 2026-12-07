# 04 — Görev Dağılımı (4 AI × 4 Ekip)

## Sahiplik haritası

| AI | Sahibi olduğu dizin | Görev | "Bitti" tanımı |
|---|---|---|---|
| **Codex** | `apps/api` | NestJS API, DB migration'ları, kimlik/roller, iş kuralları (coin, quiz, abonelik), kuyruklar, testler | Tüm uçlar sözleşmeye uygun + testler geçiyor + OpenAPI'den otomatik döküm çalışıyor |
| **Grok** | `apps/admin` | Book Studio (5 adımlı sihirbaz), araçlar (dil/seviye/yazar/kategori), kurum/plan/kupon yönetimi, wallet ekranı | İçerik ekibi kitap yükleyebiliyor; tüm admin ekranları API'ye bağlı |
| **Claude Code** | `apps/web` + `packages/ui` | Ana site (mevcut tasarım + baykuş maskot korunur), öğrenci web (okuyucu dahil), öğretmen + kurum panelleri, paylaşılan UI bileşenleri | www.li-nooks.com + www.li-nooks.kg aynı uygulamada çalışıyor; 3 panel tam |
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
