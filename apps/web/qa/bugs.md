# Web devir denetimi — 2026-12-08

Bu rapor `docs/bugs.md` için lead'e aktarılacak kayıttır. Güncel kullanıcı sahipliği yalnız
`apps/api`, `apps/web`, `packages/ui` yazmaya izin verdiği için ortak dokümana yazılmadı.

İlk denetim `main` (`b3bca4bf`) üzerinde başlatıldı. Web typecheck yeşildi. Gerçek tarayıcıda
`/`, `/login`, `/kid`, `/pricing`, `/dashboard`, `/deputy-dashboard` 200 döndü; JavaScript
hatası ve masaüstü yatay taşma görülmedi. Ana sayfa İngilizce/Rusça/Kırgızca değişti;
1013 `w*` anahtarı, dil dosyalarının tüm anahtarları ve `{placeholder}` kümeleri eşleşti.
Dört gerçek PNG maskotun tamamı sayfa kaydırıldığında yükleniyor. Canonical `.com` alanında;
üç hreflang ve `x-default` mevcut. `meta.json` ekran eşlemesi testle doğrulanıyor.

| Kimlik | İlk bulgu | Sonuç |
| --- | --- | --- |
| WEB-01 | Raf kitapları tıklanamaz; kitap detay ve okuyucu rotaları yok. | Hafta 2 çocuk akışında ele alındı. |
| WEB-02 | Google/Apple/e-posta seçenekleri yalnız bağlantı yok mesajında bitiyor. | Açık demo onayı ve Free okumaya geçiş eklendi. |
| WEB-03 | Plan yükseltme yetişkin kapısından sonra bitiyor; seçili plan incelemesi yok. | Seçim, inceleme ve ödeme yapılmadığını belirten onay eklendi. |
| WEB-04 | Öğretmen günlük verisi boş; bazı sözleşme metrikleri ve tablolar görünmüyor. | Sentetik günlük veri, dönem filtresi ve tablolar eklendi. |
| WEB-05 | Demo panelindeki çıkış bağlantısı gerçek oturum kapatıldığı izlenimi veriyor. | “Girişe dön” ve açık demo açıklaması kullanıldı. |
| WEB-06 | Ana sayfa üst metni/callout ve footer düzeni referanstan ayrışıyor; web okuyucu girişine bağlantı yok. | Referans üst metni/geri bildirim bölümü korundu; web demo bağlantısı ve kapalı sosyal kanal bölümü eklendi. |

Gerçek hesap, OAuth, ödeme, sunucu taraflı çocuk/PIN ve üretim yetki kontrolü bu mock tesliminin
kapsamında değildir. Demo bunu açıkça belirtir; şifre, token veya çocuk kişisel verisi saklamaz.
Okuyucu sadece kitap kimliğine bağlı yerel sayfa numarasını saklar. Pazarlama metnindeki referans
alıntısı canlı ana sayfadan taşınmıştır; yeni bir kullanıcı yorumu veya puan üretilmemiştir.
Eski Fêri mağaza/sosyal bağlantıları yeni Li-Nooks ürünü olarak açılmadı; fiyatlar kararlaştırılmadığı
ve gerçek ödeme bağlantısı ertelendiği için pozitif sözleşme yer tutucuları ekranda gösterilmez.

## Tekrar sınama

- `pnpm --filter @linooks/web typecheck`
- `pnpm --filter @linooks/ui typecheck`
- `pnpm --filter @linooks/web test` — 16 anlamlı sözleşme/i18n/filtre testini içerir.
- `pnpm --filter @linooks/web build` ardından `start` (aynı `.next` üzerinde dev/build birlikte çalıştırılmaz).
- Çocuk: `/kid` → raf → bir kapak → kitap → okuyucu; ileri/geri, ok tuşları, yeniden yükleme ve bitiş.
- Yetişkin: `/login` → Parent → üç giriş seçeneği; `/pricing` → plan → demo yetişkin kapısı → inceleme.
- Paneller: 7/14 günlük aktivite seçimi ve sınıf araması; boş sonuç durumu.
- Masaüstü ve 390px mobil genişlik; EN/RU/KY; canonical/hreflang; 404; erişilebilirlik.

Son ekran görüntüleri [screenshots](./screenshots/) klasöründedir.

## Son doğrulama sonucu

Üretim build'inde çocuk akışı (giriş → raf → kitap → dört sayfalık okuyucu), klavye ile sayfa
çevirme, yeniden yüklemede konuma dönme ve bitiş çalıştı. Google/Apple/e-posta demo yollarının
üçü de Free kütüphaneye ulaştı. Plan incelemesi demo yetişkin kapısı, ödeme yapılmadığı açıklaması
ve Escape ile kapanma dahil sınandı. Öğretmen dönem filtresi ve kurum sınıf araması/boş sonuç
çalıştı. Dokuz sayfa 390px genişlikte yatay taşmadı; `.kg` Host isteği `ky` döndü; eksik kitap
404 ekranı çocuk alanında kaldı. Tarayıcı JavaScript hatası görülmedi.

Axe WCAG A/AA denetiminde ana sayfa, okuyucu, öğretmen/kurum panelleri, Free kayıt onayı,
plan onayı ve mobil okuyucuda ihlal kalmadı. Bulunan sosyal ikon ARIA etiketi düzeltildi.
Mobil okuyucunun alt barı metni örtmemesi için normal akışa alındı. Bu otomatik tarama tam
bir erişilebilirlik sertifikası değildir; manuel yardımcı teknoloji UAT'si sonraki adımdır.

Canlı ana sayfanın ilk iki yaş rafındaki 7 public kapak yalnız pazarlama önizlemesi için
`public/home/covers` altına alındı. Öğrenci kitap/sayfa verisi sentetik kaldı; üretim medya
uçlarına kalıcı public URL eklenmedi. Kalan yaş rafları açıkça demo önizleme içerir.
