# 12 — Ek Varlıklar (Maskot, Avatarlar, İkon, Dil Dosyaları)

Teslim edilen dosyaların repo içi konumları ve kullanım kuralları.

## 1. Maskot (4 PNG, ~1254×1254)

| Kaynak dosya | Repo | Kullanım |
|---|---|---|
| `Linooks Maskot.png` | `assets/mascot/` + `apps/web/public/home/mascot/` | Ana maskot |
| `LN_1.png`, `LN2.png`, `Ln3.png` | aynı | Poz varyantları — hangi görsel hangi poz, tasarım ekibiyle kesinleştirilecek (`packages/ui/src/mascot.ts` TODO) |

- Web/Admin: `Mascot` bileşeni `packages/ui` üzerinden; yollar `/home/mascot/*.png`.
- Mobil: `apps/mobile/assets/mascot/` kopyası kullanılır (Hafta 1'de kopyalanacak).
- Yeni pozlar gerekirse (celebrate/read/sleep/sad/search) tasarımcı üretecek; şimdilik geçici eşleme var.

## 2. Uygulama ikonu

- `assets/icon/linooks-icon-app.jpeg` + `.png` (sips ile dönüştürüldü).
- `apps/mobile/app.json` `icon` alanına PNG verilecek (Hafta 1 mobil görevi).

## 3. Avatarlar

| Set | Dosyalar | Kural |
|---|---|---|
| **Free (3)** | `assets/avatars/free/image1..3.png` | Kayıt sırasında çocuk profili için ücretsiz seçilebilir |
| **Paid (13)** | `assets/avatars/paid/*.png` (Bee, Cat, Deer, Eagle, Hawk, Horse, Kurt, Lion, Robot, Snow leopard, Stork, Turtle, linooks) | Mağazada (store_items, kind=avatar) coin/plan ile satılır |

- Admin (Grok): Store item yönetiminde bu dosyalar yüklenecek/yansıtılacak.
- Mobil (DeepSeek): profil + mağaza ekranlarında kullanılır; Hafta 1'de `apps/mobile/assets/avatars/` kopyalanır.

## 4. Dil dosyaları

### Mobil — `apps/mobile/locales/`
- `ky.json`, `ru.json`: iç içe bölümler (`common`, `navigation`, `auth`, …) — uygulama anahtarları.
- `en`: kod içi varsayılan (İngilizce metinler kodda). i18n kütüphanesi Hafta 1'de seçilecek (i18next önerilir).

### Web — `apps/web/locales/`
- `en.json`, `ru.json`, `ky.json`: xlsx'ten üretildi, **1013 anahtar** (`w1..w1013`).
- `meta.json`: her anahtarın hangi ekranda göründüğü ("Where it appears" sütunu).
- Kural: `{placeholder}` biçimleri birebir korunur (xlsx "Read me" sayfası).
- Claude ekibi bu dosyaları i18n altyapısına bağlar; yeni metin eklerken anahtar eklenir (`docs/08` sürümleme).

## 5. Önerilen optimizasyon (tasarım ekibi)
- Maskot/avatar PNG'leri WebP'ye dönüştürülüp CDN'e alınabilir; kaynaklar `assets/` içinde kalır.
