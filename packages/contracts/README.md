# @linooks/contracts — API Sözleşme Paketi (TEK GERÇEK KAYNAK)

Bu paket; mobil, web, admin ve API katmanlarının ortak dilidir. Tüm istek/cevap tipleri
burada Zod şemaları olarak tanımlanır.

**Kurallar:**
- Şema değişiklikleri yalnızca **lead (DeepSeek Harness)** üzerinden, PR ile yapılır.
- Diğer 3 AI bu paketi yalnızca `import` eder; doğrudan düzenlemez.
- `openapi.json` otomatik üretilir: `pnpm contracts:openapi`.

## Kullanım

```ts
import { BookSummary, LoginResponse, z } from "@linooks/contracts";

const books: BookSummary[] = await api.get("/books");
```

- API doğrulama: NestJS pipe'ları bu şemaları kullanır (isteği çalıştırma öncesi doğrular).
- İstemci tip güvenliği: mobil/web aynı tipleri kullanır → şema değişirse derleme hatası alır.

## İçerik

| Dosya | Alan |
|---|---|
| `common.ts` | Ortak zarf: hata formatı, sayfalama, kimlikler |
| `enums.ts` | Tüm sabit değerler (rol, durum, dil…) |
| `auth.ts` | Giriş/oturum (veli, öğretmen, kurum, çocuk PIN) |
| `books.ts` | Kitaplar, sayfalar, seviyeler, kategoriler, arama |
| `kids.ts` | Çocuk profilleri, istatistikler, veli kayıtları |
| `schools.ts` | Okullar, sınıflar, öğretmenler, katılma istekleri |
| `reading.ts` | Okuma günlükleri, ilerleme, günlük aktivite |
| `quizzes.ts` | Quiz akışı (cevap anahtarı istemciye GİTMEZ) |
| `gamification.ts` | Coin, mağaza, rozetler, liderlik |
| `assignments.ts` | Öğretmen ödevleri |
| `messages.ts` | Mesajlar ve bildirimler |
| `reports.ts` | Rapor istek/cevap tipleri |
| `subscriptions.ts` | Planlar, abonelikler, ödemeler |
| `admin.ts` | Admin paneline özel tipler |
| `openapi.ts` | OpenAPI üretici (build aracı) |
