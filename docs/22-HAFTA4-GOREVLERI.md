# 22 — Hafta 4 Görevleri (10 Aralık)

## Durum (bu turun testi)

| Kontrol | Sonuç |
|---|---|
| Typecheck (contracts, api, web, admin, mobile) | ✅ 5/5 |
| API testleri | ✅ 279/279 |
| Web testleri | ✅ 59/59 |
| Admin testleri | ✅ geçti |
| Web rotaları | ✅ /, /login, /kid, /pricing, /dashboard, /deputy-dashboard, /privacy → 200 |
| Admin | ✅ /login 200; diğerleri oturum kapısında 307 (doğru davranış) |
| Mobil web önizleme | ✅ http://localhost:8082 (bundle 200) — iki kapılı giriş |
| API çalışır durumda | ⚠️ Docker kapalı olduğu için ayağa kalkmadı (kullanıcı Docker Desktop'ı başlatmalı) |

Codex parite raporu: `apps/web/qa/original-parity-report.md` (P1–P12 tek tek kanıtlanmış).
Grok'un test planı (`docs/19-TEST-PLANI.md`) henüz yok — Hafta 4'te tamamlanacak.

---

## A) CODEX — API + Web entegrasyonu + Admin mağaza

```
HAFTA 4 GÖREVLERİN:

1. API (apps/api) — Docker Desktop açıkken çalıştır: cp .env + docker-compose.dev.yml up;
   pnpm --filter @linooks/api start:dev. API'yi yeşil tut.
2. Reading + kids + quiz uçları (docs/02):
   POST /logs/open, PATCH /logs/{id}/progress, POST /logs/{id}/complete (coin kuralı),
   GET /kids/{kidId}/logs, /stats; POST /quiz-attempts (sunucu değerlendirme + coin/rozet),
   GET /kids/{kidId}/quiz-attempts; GET/POST/PATCH /kids (veli ilişkisi doğrulaması).
   Her uç için test + seed verisi (docs/03 şeması).
3. Web: okuyucu → quiz → sonuç akışını API'ye bağla (mock'lar korunur, `USE_API` bayrağı);
   hata/boş/offline durumları; mobil şartnamedeki (apps/web/design/18a) iki kapılı girişin
   web karşılığını /kid'de doğrula.
4. Admin: store-items ekranını avatarlarla (free 3 + paid 13) gerçek CRUD'a yaklaştır;
   kütüphane ⇄ sihirbaz veri bağlantısını doğrula; hata durumları.
5. Her PR: before/after ekran görüntüsü + testler yeşil + tip denetimi.

BİTTİ: Uçtan uca (okuyucu → quiz → coin) API ile çalışıyor; web + admin'de regresyon yok.
```

## B) GROK — Test planı (eksik teslimat) + regresyon

```
SENDEN EKSİK KALAN: docs/19-TEST-PLANI.md hiç oluşturulmamış. HAFTA 4'TE İLK İŞ BU.

1. docs/19-TEST-PLANI.md: ≥25 senaryo — admin (Book Studio 5 adım, kütüphane, araçlar,
   kurumlar, plan/kupon, wallet, rapor, mesaj), web (landing EN/RU/KY, 3 giriş, çocuk akışı,
   okuyucu, quiz, öğretmen/kurum panelleri, pricing, privacy, 404), mobil web (iki kapılı
   giriş: bireysel + sınıf kodu 1111 → Ada's şifresiz → kitap → okuyucu → quiz → coin).
2. Her senaryo: adım, beklenen, gerçek, durum, kanıt (ekran görüntüsü yolu).
3. Codex'in parite raporundaki P1–P12'yi bağımsız doğrula (varsa sapma → bug).
4. Regresyon: önceki bulgular (docs/bugs.md) kapandı mı?
5. Bulguları docs/bugs.md'ye işle (Kritik/Orta/Düşük). Cuma: docs/19 sonuna haftalık özet.

KURAL: Kod yok; sadece docs/19 + docs/bugs.md. Ortam: web 3000, admin 8081, mobil web 8082.
```

## C) DEEPSEEK (lead) — Mobil entegrasyon + final QA hazırlığı

- Mobil: iki kapılı giriş korunur; API'ye bağlanma (EXPO_PUBLIC_API_URL), okuyucu sesi (expo-audio),
  quiz cevaplarının sunucuya gönderimi; offline kuyruk.
- Final QA: Codex + Grok testleri birleştirilir; `docs/20-FINAL-QA.md` onay raporu.
