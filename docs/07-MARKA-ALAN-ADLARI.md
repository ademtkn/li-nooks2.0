# 07 — Marka, Alan Adları ve Tasarım Varlıkları

## Alan adları

| Ortam | Alan adı |
|---|---|
| Web (üretim) | `https://www.li-nooks.com` ve `https://www.li-nooks.kg` |
| API (üretim) | `https://api.li-nooks.com` (ana) + `https://api.li-nooks.kg` (takma ad) |
| Admin (üretim) | `https://admin.li-nooks.kg` |

**Kurallar:**
- İki web alan adı **aynı** Next.js uygulamasını sunar. `li-nooks.kg` için varsayılan dil `ky`,
  `li-nooks.com` için `en` (kullanıcı seçimi kalıcı olarak saklanır).
- Tek canonical tercihi: ana (canonical) alan `www.li-nooks.com`; `.kg` kullanıcıyı aynı siteye taşır
  (dil değişkeniyle). SEO için `rel=canonical` + `hreflang` kurulur.
- TLS: tüm alanlarda zorunlu HTTPS (Cloudflare önerilir).

## Korunacak marka varlıkları (mevcut siteden)

| Varlık | Mevcut kaynak | Yeni kullanım |
|---|---|---|
| Baykuş maskot | `home/mascot/owl-wave.webp`, `owl-books.webp`, `owl-tablet.webp`, `owl-peek.webp` | `packages/ui` → `Mascot` bileşeni (poz: wave/books/tablet/peek + yeni: celebrate/read/sleep/sad/search) |
| Logo | `li-nooks-logo-white.png` | Aynen + dark/light varyant |
| Uygulama ikonu | `app-icon.png` | Aynen (mağaza geçişi) |
| Renk dili | koyu zemin + canlı renkler | `packages/ui/src/tokens.ts` |
| Yaş grupları | 3-5 / 6-8 / 9-11 / 12-14 | Keşfet ve pazarlama ekranlarında |
| Karşılaştırma tablosu / sloganlar | ana sayfa içeriği | Web portunda birebir korunur |

## Tasarım kaynağı

`apps/web` ekibi ana sayfayı **https://li-nooks.com/ mevcut görünümünden** birebir portlar
(HTML/yapı referans olarak kullanılabilir; varlıklar `apps/web/public/` altına kopyalanır).
Yeni ekranlar aynı tasarım diliyle genişletilir — tasarım sistemi `packages/ui`'dan beslenir.

## Mağaza kimlikleri (KARAR: yeni kimlik)

- **Karar:** Yeni kimlikler açılacak: iOS bundle id + Android package = **`com.li-nooks.app`**
  (alternatif `kg.li-nooks.app` tek noktadan değiştirilebilir: `apps/mobile/app.json`).
- Eski uygulama (com.ferikids.app / id6446984874) "Fêri" kimliğiyle kalır; Li-Nooks ayrı ürün olarak yayınlanır.
