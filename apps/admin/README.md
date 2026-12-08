# @linooks/admin — Book Studio ve Yönetim (Sahip: Grok)

## Görev
Eski Directus'un yerine geçen, **kullanışlı** özel admin paneli.

## Ekranlar
| Rota | Ekran |
|---|---|
| `/login` | Admin girişi (2FA destekli) |
| `/` | Özet (AdminDashboardStats) |
| `/books` | Kütüphane: filtre (dil/seviye/durum/kategori) + arama + satır ve toplu işlem |
| `/books/new` | **Book Studio sihirbazı:** 1 Genel Bilgiler → 2 Sayfalar (sürükle-bırak) → 3 Ses (yükleme + TTS) → 4 Quiz (max 20 soru) → 5 Yayınla |
| `/books/[id]/edit` | Düzenleme + revizyon geçmişi |
| `/tools/languages` `/tools/levels` `/tools/categories` `/tools/authors` `/tools/publishers` `/tools/topics` `/tools/store-items` | Araçlar ve avatar mağazası |
| `/schools` `/schools/[id]` | Kurumlar + detay (sınıf/öğretmen/abonelik) |
| `/plans` `/coupons` `/coin-settings` `/app-versions` `/home-sections` | Gelir ve sistem araçları |
| `/wallet` | Gelir, abonelikler, faturalar |
| `/messages` | Toplu/bireysel mesaj gönderme |
| `/reports` | Admin raporları |

## Kurallar
- Sözleşme: `docs/02` (admin uçları) + `@linooks/contracts` (`admin.ts`).
- Yükleme akışları doğrudan S3'e imzalı URL ile gider; büyük dosyalar kuyruğa alınır.
- UI: shadcn/ui + `packages/ui` token'ları (maskot yalnızca hafif dokunuş).
- API hazır olana kadar `src/mocks/`.
