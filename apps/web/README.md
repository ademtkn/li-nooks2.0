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
