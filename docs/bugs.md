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
