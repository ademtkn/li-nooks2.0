# 23 — Hafta 5 Görevleri (11 Aralık)

## Bu turun denetim sonucu

| Kontrol | Sonuç |
|---|---|
| Typecheck (5 paket) | ✅ 5/5 |
| API testleri | ✅ 299/299 (25 suite) |
| Web testleri | ✅ 74/74 |
| Admin testleri | ✅ 30/30 |
| Servisler | ✅ web :3000 · admin :8081 (307 oturum kapısı) · mobil web :8082 · **API :3001/health 200** |
| Web rotaları | ✅ /, /login, /kid, /dashboard, /deputy-dashboard → 200 |
| Grok test planı | ✅ `docs/19-TEST-PLANI.md` (P1–P12 + 55 satır senaryo) |
| Codex parite | ✅ `apps/web/qa/original-parity-report.md` |

**Bulgu değerlendirmesi**
- **B-01 (OAuth düğmeleri işlemsiz):** Doğru — düğmeler yer tutucu. Gerçek OAuth bu hafta (Codex).
- **B-03 (mobil okuyucu emoji):** Doğru — sayfalar mock. Gerçek görsel/ses bu hafta (DeepSeek).
- **B-04 (bireysel giriş → /home):** Kodda `router.replace("/pin")` doğru; eski bundle'da gözlenmiş olabilir. Grok yeniden test edecek.
- **B-10 (API kapalı):** Kapandı — API 200.

---

## A) CODEX — OAuth + abonelik + raporlar + TTS

```
HAFTA 5 GÖREVLERİN:

1. GERÇEK OAuth (Google/Apple) — B-01 kapanışı:
   - API: POST /auth/oauth/{provider} (idToken doğrulama: Google tokeninfo, Apple JWKS),
     hesap yoksa oluştur (Free plan), LoginResponse dön; GET /auth/oauth/{provider}/url (web).
   - Web: /login ve /kid girişinde Google/Apple gerçek yönlendirme; hata durumları.
   - Test: mock idToken ile birim test; gerçek sağlayıcı anahtarları .env.example'a (boş).
2. Abonelik/plan uçları (HTTP mock): GET /plans, GET /subscriptions/me,
   POST /subscriptions/checkout (FinansLine yönlendirme stub'ı), POST /subscriptions/redeem,
   POST /webhooks/payment/{provider} (imza stub). Web /pricing akışını bu uçlara bağla.
3. Raporlar: POST /reports (sınıf/okul filtreleri), POST /reports/export → ExportJob,
   GET /reports/exports/{jobId}; öğretmen ve kurum panellerine bağla (demo veri).
4. Admin: store CRUD'u API'ye tam bağla (avatar kataloğu kalıcı), TTS kuyruğu (BullMQ + Polly stub),
   ses işleme durumları ekranda.
5. API'yi docker-compose ile tek komut çalışır tut; health + rate limit + audit doğrula.

BİTTİ: OAuth uçtan uca (web + API); pricing/raporlar API'ye bağlı; admin store kalıcı; testler yeşil.
```

## B) GROK — Yeni özellik testi + B-04 doğrulaması

```
HAFTA 5 TEST GÖREVLERİN:

1. B-04'ü yeniden test et: mobil web'de bireysel giriş → e-posta/şifre → PIN ekranı açılıyor mu?
   (yeni bundle). Açılmıyorsa ekran görüntüsü + konsol hatası ile docs/bugs.md'ye yaz.
2. OAuth testi: Google/Apple düğmeleri gerçek yönlendirme yapıyor mu; iptal/hata durumları.
3. Abonelik: /pricing → plan seç → checkout adımı (mock) → durum; kod ile yükseltme.
4. Raporlar: öğretmen/kurum panelinde tarih aralığı + dışa aktarma; boş/hata durumları.
5. Mobil web: sınıf kodu 1111 → Ada's → kitap → okuyucu → quiz → coin; API bağlıysa log/quiz kaydı.
6. Regresyon: docs/19'daki tüm senaryolar + yeni özellikler; bulgular docs/bugs.md
   (Kritik/Orta/Düşük + kanıt). Cuma: docs/19 sonuna haftalık özet.

KURAL: Kod yok; sadece docs/19 + docs/bugs.md. Ortam: web 3000, admin 8081, mobil web 8082,
API 3001 (artık çalışıyor).
```

## C) DEEPSEEK (lead) — Mobil gerçek içerik + API entegrasyonu

- Okuyucu: gerçek sayfa görselleri (mock SVG/PNG üretimi) + `expo-audio` ile ses çalma +
  vurgu işaretleri (HighlightMark).
- API bağlama: `EXPO_PUBLIC_API_URL` ile `/books`, `/books/{id}/pages`, `/logs/*`,
  `/quiz-attempts`; mock → gerçek geçiş bayrağı; offline kuyruk (AsyncStorage).
- Final QA hazırlığı: `docs/20-FINAL-QA.md` taslağı + sürüm kontrol listesi.
- Entegrasyon testi: mobil web → API uçtan uca.
