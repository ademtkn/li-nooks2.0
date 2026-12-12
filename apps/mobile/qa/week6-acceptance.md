# Hafta 6 — mobil referans eşlemesi ve kabul kanıtı

İnceleme tarihi: 12 Aralık 2026, Asia/Bishkek. Kaynak: `docs/24-DESIGN-REFERENCE.md`, `docs/design-ref/reference-text.txt` ve PDF sayfa görselleri. Bu belge **kaynak ve otomatik test incelemesidir**; iOS/Android cihazında görsel kabul, tablet ekran görüntüsü veya tamamlanmış native uçtan uca test iddiası içermez. Bunların son doğrulaması root QA kapsamında bekliyor.

Uygulama örnek öğrenci, kitap, rozet, bakiye veya istatistik üretmez. Aşağıdaki API yolları `EXPO_PUBLIC_API_URL` altındadır; cevaplar `@linooks/contracts` ile doğrulanır. API erişimi yoksa örnek veriye geçilmez. Ürün metinleri EN/KY/RU olarak bulunur; sunucunun sağladığı kitap/rozet başlıkları değiştirilmeden gösterilir.

## UI-01…UI-22 eşlemesi

“Kaynakta” çalışan kaynak akışının bulunduğunu belirtir; cihazdaki son görsel kabulü belirtmez. “Kısmi” satırındaki eksik özellik ayrıca yazılıdır.

| Referans | Gerçek rota / ortak kaynak | Veri ve işlev | Boş / hata / offline / açık sınır |
|---|---|---|---|
| UI-01 Karşılama | `/`, `app/index.tsx`; `AuthCard`, `LanguageControl` | Gerçek marka ve maskot varlıkları; bireysel / sınıf kapısı; girişten önce EN/KY/RU seçimi. | Kaynakta. Ağ gerektirmeyen karşılama; sınıf kapısı özel profil erişimi sağlamaz. |
| UI-02 Hesap girişi | `/login-individual`, `app/login-individual.tsx` | `POST /auth/login`, `LoginRequest` / `LoginResponse`; şifre görünürlüğü, gönderim durumu, gerçek parent oturumu. | Kısmi. Hatalı form ve bağlantı hatası görünür; `/register` gerçek kayıt servisi bulunmadığını açıklar. Sahte hesap oluşturulmaz. |
| UI-03 Sınıf kodu | `/login-class`, `app/login-class.tsx` | Sözleşmedeki sınıf kodu biçimi doğrulanır; kod oturum bağlamında tutulur; ardından hesap girişi ve yetkili profil seçimi. | Kısmi. Public sınıf doğrulama/roster ucu yoktur. Kodun biçimden geçmesi sunucuda sınıf bulunduğu anlamına gelmez. Kod tek başına öğrenci adı/özel veri açmaz. |
| UI-04 Profil seçimi | `/profiles`, `/pin`; `app/profiles.tsx`, `app/pin.tsx` | `GET /kids`, `POST /auth/kid`; yalnız velinin çocukları, varsa seçilen sınıf koduyla filtrelenir. `POST /kids` gerçek çocuk ekleme diyalogu. | Kısmi. Yükleniyor, boş sahipli profil listesi, hata ve tekrar deneme. Öğretmen kartı/public sınıf listesi icat edilmedi. PIN doğrulanmadan çocuk alanına girilmez. |
| UI-05 5 sayfa rozeti | Okuyucu / quiz üzerinde `BadgeCelebration`, `src/components/profile-widgets.tsx` | Yalnız gerçek complete/quiz cevabının `newBadges` dizisi; maskot, gerçek rozet görseli ve onay düğmesi. | UI-05–08 tek bileşende birleşir. Sunucu bu rozeti vermediyse cihaz “5 sayfa” ödülü üretmez; boş dizi kutlama açmaz. |
| UI-06 10 sayfa rozeti | Aynı `BadgeCelebration` | Gerçek sunucu rozet başlığı/açıklaması; birden fazla ödül sırayla aynı diyalogda. | UI-05 ile aynı. Sabit eşik veya istemci ödül hesabı yok; kapatınca önceki ekran kalır. |
| UI-07 20 sayfa rozeti | Aynı `BadgeCelebration` | Gerçek sunucu rozet verisi, 180 ms giriş hareketi. | UI-05 ile aynı. Reduced motion açıksa hareket kapalı; erişilebilirlik API'si kullanılamazsa da güvenli hareketsiz varsayılan korunur. |
| UI-08 50 sayfa rozeti | Aynı `BadgeCelebration` | Tek ortak dialog; Awesome / sıradaki rozet; sunucu sonucundaki ödüller. | UI-05 ile aynı. İstemci rozet verme veya aynı ödülü yerel bakiyeye tekrar yazma işlemi yapmaz. |
| UI-09 Ana sayfa | `/home`, `app/(kid)/home.tsx`; `BookRail` | `GET /home`, `/categories`, `/books?section=new&language=…`; aktif çocuk adı/avatarı, API kitaplarından afişler, raflar ve devam kartı. | Kaynakta. Yükleniyor, API hatası/tekrar deneme, boş kitap listesi. Bildirim verisi uydurulmaz. Devam kartı gerçek kitap detayına gider. |
| UI-10 Öneri rafı | `/home`, `/explore`; `src/features/reading/book-rail.tsx` | API'nin `HomePayload.sections` kitapları; ortak yatay `BookRail`, kitap seçimi, tüm listeye geçiş; gerçek kategori/seviye filtreleri. | Kaynakta. Boş raf çizilmez; katalog boş/hata durumları görünür. Kişiselleştirme algoritması veya “trend” listesi istemcide icat edilmez. |
| UI-11 Kitap arama | `/search`, `app/(kid)/search.tsx` | `GET /search?q=…`, `/categories`; kitap/yazar/kategori sorgusu, gerçek sonuç kitapları, kategori etiketinden `/explore` filtresi. | Kaynakta. İlk boş sorgu, yükleniyor, sonuç yok, bağlantı/API hatası ve tekrar deneme. API trending verisi sağlamadığı için sahte Trending Searches gösterilmez. |
| UI-12 Profil hızlı menüsü | `ProfileSheet`, `src/components/kid-navigation.tsx`; `(kid)/_layout.tsx` | Alt menüde aktif çocuğun avatarı; My Profile → `/profile`, Settings → `/settings`. | UI-12/21 tek ortak diyalogda birleşir. Menü kapatma ayrı profil seçimi veya veri değişikliği yapmaz; epoch değişiminde kapanır. |
| UI-13 Öğrenci profili | `/profile`, `src/features/profile/profile-screen.tsx` | `GET /kids/{id}/stats`, tüm `/kids/{id}/logs` sayfaları, `/kids/{id}/badges`; gerçek profil/avatar/sınıf, kitap ve sayfa toplamı. Hours Read yalnız `mode=read` sürelerinin toplamıdır. | Kaynakta. Veri alınamayan istatistikler `—`; sahte sıfır üretilmez. Hata/offline/oturum gereği ve tekrar deneme. Switch Profile aktif çocuk/proof'u temizleyip `/profiles` açar. |
| UI-14 Rozetler ve geçmiş | `/profile`, `ReadingRows`, `src/features/profile/components.tsx` | Gerçek kazanılmış `BadgeAward[]`; kitap/tarih/süre/sayfa içeren en son beş log; tüm günlük için `/reading-log`. | Kısmi. Boş kazanılmış rozet/geçmiş durumu. Sözleşme kazanılmamış rozet kataloğu veya eşik alanı taşımadığı için hayali kilitli 5/10/20/50/100/Quiz Master kartları yoktur. |
| UI-15 Rozet ayrıntısı | `BadgeDetails`, `src/components/profile-widgets.tsx` | Seçilen gerçek `BadgeAward`; rozet görseli, açıklaması, kazanılma tarihi, Got it ve X. | Kaynakta, yalnız kazanılmış rozetler. Ayrı yapılandırılmış threshold verilmediği için koşul açıklaması sunucunun açıklamasıdır; yeni koşul/tarih icat edilmez. Eski profilin açık ayrıntısı yeni epoch'ta gizlenir. |
| UI-16 Günlük okuma kaydı | `/reading-log`, `ReadingLogScreen`, ortak `DatePicker` | Aktif çocuğun tüm gerçek logları; yerel saat diliminde gün gruplama; önceki/sonraki gün, takvim, Today ve geri. | Kaynakta. Gelecek günler kapalı; boş gün için açıklama/kitaplara dön; yükleniyor/hata/offline/tekrar deneme. Eksik tarih `Invalid Date` veya 1970'e çevrilmez. |
| UI-17 Avatar özelleştirme | `/avatar`, `src/features/profile/avatar-screen.tsx` | `GET /store/items`, yalnız avatar türünde ücretsiz veya sahipli öğeler; büyük önizleme, yatay seçim; `PATCH /kids/{id}` ardından sahipli profil yeniden okunup onaylanır. | Kaynakta. Katalog boş/hata; kaydetme beklenir, doğrulanmayan cevap başarı sayılmaz. Ücretli/sahipsiz öğe için yerel equip/sahte satın alma yoktur. |
| UI-18 Kişisel kitaplık | `/library`, `src/features/profile/library-screen.tsx` | Recent gerçek loglardan kitap başına en son kayıt; gerçek detay/kısa ömürlü medya `/books/{id}`; Favorites cihazda yalnız kitap ID'leriyle parent+çocuk bazında saklanır. | Kısmi. Recent/Favorites yükleniyor, boş/hata/offline/tekrar deneme; doğrulanmış toplam yoksa yüzde uydurulmaz. Downloaded açıkça offline indirme desteğinin bulunmadığını söyler. |
| UI-19 Kitaplık ikinci görünüm | Aynı `/library` ve `LibraryBookCard` | UI-18 ile aynı ekran; karttaki son tarih ve bilinen toplamdan gerçek ilerleme; kitap detayından Read/Listen akışı. | UI-18/19 birleştirildi. Kopya kitaplık veya ikinci veri modeli yok. Favori yazısı ancak cihaz depolaması onaylandıktan sonra güncellenir. |
| UI-20 Ödevler | `/assignments`, `src/features/profile/assignments-screen.tsx` | `GET /assignments?kidId=…`; gerçek `Assignment[]`, toplam ve ayrı assigned/in_progress/completed/overdue sayaçları; filtre, tarih, kitap ve bilinen ilerleme. | Kaynakta. API yoksa unavailable; sahte ödev yok. Completed teslim tarihi geçince overdue olmaz; diğer durumlar geçerli geçmiş tarihle overdue olur. Sıfır toplamdan yüzde, eksik tarihten 1970, hayali “expired” kilidi üretilmez. |
| UI-21 Ödevden profil menüsü | UI-12 ile aynı `ProfileSheet`, `/assignments` üzerindeki ortak avatar sekmesi | Aynı aktif profil ve ayarlar bağlantıları. | UI-12/21 birleştirildi. Paneli yalnız kapatmak açık sekmenin rotasını değiştirmez; native odak/kapanış davranışının cihaz kabulü bekliyor. |
| UI-22 Ayarlar | `/settings`, `src/features/profile/settings-screen.tsx` | Gerçek oturum dilini/i18n'i değiştiren EN/KY/RU seçenekleri; yardım/SSS açıklamaları; kurulu Expo yapılandırmasından sürüm. | Kısmi. Mailbox ayar servisi ve update/OTA entegrasyonu yok: açıklayıcı diyalog gösterilir, kaydedildi/güncel/indirildi denmez. Gerçek maskot kullanılır. |

## Okuyucu ve quiz — referans dışındaki mevcut akış

- `/book/[id]` gerçek `BookDetail` ve aktif çocuğun loglarını okur. Kitap+mod için en güncel log tamamlanmamışsa Read/Listen düğmesi Continue olur. `/reader/[id]` her bilinçli ziyaret için sunucudan tekrar log alır; URL'den logId kabul etmez. Sunucunun `ReadingLog.pagesRead` alanı monoton en ileri sayfadır; kesin son bakılan sayfa veya sesin saniye konumu olduğu iddia edilmez.
- Resume aynı logId, kayıtlı sayfa ve kümülatif secondsSpent ile sürer; yeni bir log yaratıp önceki okumayı çoğaltmaz. En güncel log tamamlanmışsa eski unfinished log yeniden diriltilmez, yeni okuma açılır. Eski profil/epoch yanıtları uygulamaya geçirilmez.
- Okuyucu geri düğmesi progress onayını bekler. Otomatik kayıtta sayfa/süre API'ye gönderilir; ağ yokken kayıt onaylanmış gibi gösterilmez. Native işletim sistemi geri/uygulama sonlandırma davranışının son cihaz testi henüz yapılmadı.
- `POST /logs/{id}/complete` ilk denemede sayfa/süre gövdesini dondurur. Son PATCH onaylandıktan sonra POST cevabı kaybolursa retry aynı POST'u tekrar gönderir; tamamlanmış loga yeniden PATCH atıp 409'da kilitlenmez. Ödül yalnız sunucu cevabından gösterilir.
- `/quiz/[id]` gerçek questions payload ve `POST /quiz-attempts` sonucu kullanır. Cihazda cevap anahtarı/coin hesaplaması yoktur; retry cevaplar, süre ve Idempotency-Key'i korur. Rozet kutlaması yalnız gerçek `newBadges` ile açılır.

## Kaynakta doğrulanan ortak davranışlar

- Ortak gece gökyüzü, beyaz yuvarlak kartlar, koyu mavi ana işlem ve gerçek marka/maskot varlıkları kullanılır. Giriş `AuthCard`, ana akış `Screen`/`Card`/`Button` ve ortak profil/rozet/takvim diyaloglarını paylaşır.
- Alt gezinme Browse / Search / avatar / Library / Assignments içerir. `TABLET_BREAKPOINT` üstünde yan gezinme; profil kimlik/istatistik kartlarında geniş ekran düzeni; kitap gridinde sütun uyarlaması; okuyucuda yatay geniş ekranda çift sayfa kaynakta bulunur. Bunlar gerçek tablet ekran görüntüsü kanıtı değildir.
- Safe area bileşenleri ve en az 48 dp temel dokunma hedefleri kaynakta tanımlıdır. Dil anahtar eşleşmesi testlidir; EN/KY/RU uzun metin taşması, VoiceOver/TalkBack, klavye/odak ve renk kontrastının son cihaz/görsel kabulü bekliyor.
- Parent access/refresh token ve PIN proof süreç belleğindedir. Favoriler AsyncStorage'a yalnız sürüm ve kitap ID'lerini, parent+çocuk kapsamlı anahtarla yazar; şifre/PIN/token/imzalı URL veya kitap/profil payload'ı yazılmaz. API 401 ve profil değişimi oturum bağlamı kaybını görünür kılar.

## Doğrulama kaydı

Bu belgeye temel olan yerel kontroller:

```sh
pnpm --filter @linooks/mobile typecheck
pnpm --filter @linooks/mobile test
pnpm exec biome check apps/mobile/src/features/profile apps/mobile/src/components/profile-widgets.tsx
```

Bu kaydı hazırlarken typecheck ve **33/33 mobil test geçti**; profil/ortak widget kaynakları ile değişen okuma dosyaları Biome kontrolünden geçti. Profil saf testleri 7/7: üç dilde anahtar/placeholder eşleşmesi; geçersiz/epoch tarihleri; takvim, DST ve yerel gün gruplama; yalnız okuma süresinden saat hesabı; birbirini dışlayan ödev sayaçları; favorilerin parent+çocuk izolasyonu, eşzamanlı yazıların korunması ve başarısız cihaz yazısında sahte başarı oluşmaması. Okuma/quiz testleri sunucu ödülü, aynı logla retry, profil değişimi, donmuş quiz denemesi, yanlış şık engeli ve geçerli kitap rota ID'lerini kapsar. Completion kayıp-cevap, gerçek logdan resume ve tamamlanmış kitabı yeni oturumda yeniden okuma regresyonları da geçti. Toplam ayrıca transport/session izolasyon testlerini içerir. Sonraki root QA çalışması bu anlık sonucu güncelleyebilir.

Bu aşamada **native screenshot ve mobil/tablet uçtan uca kabul bekliyor**. Görüntü verilmeden “referansla görsel parite tamamlandı” denmez; kayıt/public sınıf listesi/offline indirme/mailbox/update/henüz kazanılmamış rozet kataloğu tamamlanmış özellikler olarak sayılmaz.

## Root doğrulaması

- Son kaynakta typecheck ve **33/33 test geçti**; mobilin değişen kaynakları Biome kontrolünden geçti.
- `pnpm --filter @linooks/mobile build` Expo web çıktısını üretti.
- `expo export --platform ios --platform android --output-dir .runtime/native` iki Hermes paketini de üretti. Bu kontrol cihazda native çalışma, VoiceOver/TalkBack veya mağaza derlemesi kabulü değildir.
- 375×667 Chrome cihaz görünümünde gerçek açılış ve giriş kartı incelendi. [Açılış ekranı](screenshots/week6-phone-welcome.png) gerçek tarayıcı yakalamasıdır; çizilmiş prototip değildir.
- `88096594` kaynaklarından değiştirilmeden ayrılan önceki mobil sürümün web çıktısı yerel `127.0.0.1:8085` adresinde hazırlandı; güncel çıktı `127.0.0.1:8084` adresinde incelendi. Bu adresler yalnız geliştiricinin makinesinde çalışır.
- Sonraki before/after ve tablet yakalamaları sırasında bilgisayar kullanım servisi `Sky Computer Use service startup request failed` hatası verdi. Bu nedenle tüm 22 ekran için görsel parite, dil geçişi ve gerçek cihaz kabulü henüz kapatılmadı.
- Docker motoru ve API health çağrısı zaman aşımına düştü; son gerçek API giriş→okuyucu→quiz uçtan uca koşusu tamamlanamadı. Hatalı deneme başarılı sayılmadı, örnek veri/API taklidi eklenmedi.

- Açılış yakalamasındaki dekoratif bulutun sayfa sınırı dışına taşması görüldü; NightSky kaplaması ve ekran kökü clip edildi. Yukarıdaki PNG bu düzeltmeden önceki ara kontrol kaydıdır. Son kaynağın yenilenmiş yakalaması CUA toparlandığında alınmalıdır; dosya kesilip/düzenlenip son kanıt gibi sunulmadı.
