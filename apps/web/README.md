# @linooks/web — Next.js (Sahip: Claude Code)

## Görev
1. **Ana site:** mevcut https://li-nooks.com tasarımının birebir portu (stil + baykuş maskot).
   Varlıklar `public/` altına kopyalanır; kaynak liste: `docs/07-MARKA-ALAN-ADLARI.md`.
2. **Öğrenci web:** giriş → anasayfa → keşfet → okuyucu → quiz (ekran şartnamesi:
   `planlama/Li-Nooks_Mobil_Ekran_Tasarimi.md` S-serisi ekranlarla birebir uyumlu).
3. **Öğretmen paneli** (`/dashboard`) ve **kurum paneli** (`/deputy-dashboard`).
4. `packages/ui` sahibi de bu ekibin — ortak bileşenler orada.

## Sayfalar (rota haritası)
- `/` ana site · `/login` öğretmen · `/login-deputy` kurum · `/kid` öğrenci girişi
- `/kid/home` · `/kid/explore` · `/kid/book/[id]` · `/kid/reader/[id]` · `/kid/quiz/[id]`
- `/dashboard` öğretmen · `/deputy-dashboard` kurum
- `/pricing` · `/privacy` · `/terms` (gizlilik zorunlu)

## Kurallar
- Alan adları: `www.li-nooks.com` (varsayılan `en`) + `www.li-nooks.kg` (varsayılan `ky`);
  `rel=canonical` + `hreflang` (bkz. `docs/07`).
- Dil dosyaları: `src/../locales/{en,ru,ky}.json` (1013 anahtar `w1..w1013`) + `meta.json`
  (anahtar → ekran) — i18n bu dosyalara bağlanır; `{placeholder}` birebir korunur (docs/12).
- Maskot: `public/home/mascot/*.png` GERÇEK dosyalar (docs/12); `packages/ui` Mascot bileşeni.
- Giriş seçenekleri: Google · Apple · E-posta (docs/02 kimlik bölümü).
- API hazır olana kadar `src/mocks/` kullan; sözleşme tipleri `@linooks/contracts`'tan.
- Çocuk güvenliği: dış link yok, reklam yok, PIN kapıları aynı kurallarla (bkz. mobil şartname §9).

## Çalıştırma

```bash
pnpm install && pnpm contracts:build
cp apps/web/.env.example apps/web/.env.local
pnpm --filter @linooks/web dev        # http://localhost:3000
pnpm --filter @linooks/web test       # dil kuralları + sahte veri ↔ sözleşme
```

## Dil (i18n)

- Öncelik: `?lang=ru` → `ln_locale` çerezi → alan adı (`.kg` → `ky`, diğerleri → `en`).
- Adresler öneksizdir; `src/middleware.ts` içeride `app/[locale]/` yoluna yönlendirir.
- Eski `w1..w1013` anahtarları değiştirilmez. Yeni metinler isimli anahtarla (`home.hero.title`)
  aynı dosyalara ve `meta.json`'a eklenir. Dosyalar xlsx'ten yeniden üretilirse bu anahtarlar
  korunmalıdır.
- İstemci bileşenine yeni bir `w*` anahtarı gerekiyorsa `src/i18n/dictionary.ts` → `panelKeys`.
- canonical/hreflang `src/components/seo-links.tsx` ile basılır (`metadata.alternates` kök yolda
  `?lang=` kısmını siliyor).

## Yayın notu

Aynı adres, çereze ve alan adına göre farklı dilde döner. Önde bir CDN/proxy HTML önbelleklerse
anahtara `Host` + `ln_locale` çerezi eklenmeli ya da HTML önbelleklenmemelidir.

## Bilerek geçici olanlar

| Konu | Durum |
|---|---|
| Veri | `src/mocks/` — tek kapı `src/lib/api.ts` |
| Oturum | Yok; paneller korumasız ve "Demo data" etiketli |
| Veli kapısı | Çarpma sorusu; API gelince veli şifresi (S-90) |
| Mağaza/sosyal bağlantıları | `src/config/site.ts` içinde kapalı |
| Kitap kapakları | Uydurma SVG ("Sample covers") |
| Fiyatlar, gizlilik, şartlar | İskelet; onaylanmış metin/fiyat yok |
