# Hata Panosu (docs/bugs.md)

Ekipler bulgularını buraya yazar; lead haftalık entegrasyonda temizler.

## Açık

| # | Tarih | Uygulama | Açıklama | Durum | Sahip |
|---|---|---|---|---|---|
| B-01 | 2026-12-08 | web | Gerçek hesap/OAuth/ödeme/sunucu PIN'i mock kapsamı dışında — API bağlanınca yapılacak | açık | Codex (H3+) |
| B-02 | 2026-12-08 | admin | Book Studio adım 3-4-5 (ses+TTS, quiz builder, yayınla) kilitli — Hafta 3 | açık | Grok (H3) |
| B-03 | 2026-12-08 | mobil | Okuyucu sayfa görselleri + ses gerçek değil (emoji mock); quiz akışı yok | açık | DeepSeek (H3) |

## Kapatılan (Codex web H2 devir denetimi — apps/web/qa/bugs.md'dan)

| # | Bulgu | Sonuç |
|---|---|---|
| WEB-01 | Raf kitapları tıklanamaz; detay/okuyucu rotası yok | Çocuk akışı eklendi (kitap → okuyucu) |
| WEB-02 | Google/Apple/e-posta seçenekleri çıkmazdaydı | Demo onayı + Free okuma geçişi eklendi |
| WEB-03 | Plan yükseltme yetişkin kapısında bitiyordu | Seçim + inceleme + demo ödeme onayı eklendi |
| WEB-04 | Öğretmen günlük verisi boş | Sentetik günlük veri + dönem filtresi + tablolar |
| WEB-05 | Demo çıkışı gerçek oturum gibi görünüyordu | "Girişe dön" + açık demo açıklaması |
| WEB-06 | Ana sayfa/footer referanstan ayrışıyordu | Referansla hizalandı; web demo bağlantısı eklendi |

## Doğrulama notları (Codex H2)
- Web typecheck/build ✅ · 16 sözleşme/i18n/filtre testi ✅ · EN/RU/KY · canonical/hreflang · 4 gerçek maskot yükleniyor
- Ekran görüntüleri: `apps/web/qa/screenshots/` (home, book-detail, reader, dashboards, premium, signup)

## 10 Aralık — test turu (lead)

| # | Bulgu | Durum |
|---|---|---|
| B-10 | API (localhost:3001) Docker kapalı olduğu için çalışmıyor; web/admin mock ile ayakta | Açık — Docker Desktop başlatılmalı |
| B-11 | Grok test planı (docs/19) teslim edilmemiş | Açık — Hafta 4 ilk iş |
| B-12 | Codex parite raporu P1–P12 tamam; Grok bağımsız doğrulaması bekleniyor | Açık — Hafta 4 |

**Smoke (10 Aralık):** web /, /login, /kid, /pricing, /dashboard, /deputy-dashboard, /privacy → 200;
admin /login → 200; / ve /books → 307 (oturum kapısı); mobil web :8082 → 200.
**Kalite:** typecheck 5/5 · api 279 test · web 59 test · admin testleri yeşil.

## 11 Aralık — denetim turu (lead)

| # | Bulgu | Durum |
|---|---|---|
| B-01 | Google/Apple düğmeleri işlemsiz (placeholder) | Açık — Hafta 5 OAuth (Codex) |
| B-03 | Mobil okuyucu emoji placeholder | Açık — Hafta 5 gerçek görsel/ses (DeepSeek) |
| B-04 | Bireysel giriş /home açıyor iddiası | Kod doğru (`/pin`); eski bundle şüphesi — Grok yeniden test |
| B-10 | API kapalı | Kapandı — :3001/api/v1/health → 200 |
| B-11 | Test planı yok | Kapandı — docs/19 teslim (55 satır) |
| B-12 | Parite bağımsız doğrulama | Kapandı — Grok P1–P12 doğruladı |

**Smoke (11 Aralık):** 5×typecheck · api 299 · web 74 · admin 30 · web rotaları 200 · API health 200.
