# Li-Nooks — Mobil tasarım şartı v2

Teslim tarihi: 8 Aralık 2026; orijinal giriş paritesi güncellemesi: 9–10 Aralık 2026.
Tasarım: Codex. Mobil uygulama: DeepSeek.
Lead teslim hedefi: `docs/18a-MOBIL-TASARIM-SARTI.md`. `docs/` sahipliği lead'de olduğu
 için kaynak bu dosyada teslim edilir; mobil kaynak koduna müdahale edilmez.

Bu şart, `planlama/Li-Nooks_Mobil_Ekran_Tasarimi.md` içindeki bütün S/P/Q ekranlarının
v2 görsel karşılığıdır. Mevcut API sözleşmeleri, ebeveyn kapısı ve içerik hakları korunur.
Yeni bir endpoint, ürün fiyatı veya ödül formülü tanımlamaz.

## Ortak görsel sistem

Tek token kaynağı `packages/ui/src/tokens.ts` ve `packages/ui/styles.css`.
Mobil uygulama token değerlerini kendi tema sistemine eşler; web CSS'ini import etmek gerekmez.

| Token / kullanım | Koyu | Açık |
|---|---|---|
| Ana zemin | `#16257D` | `#F1F8FD` |
| Yüzey / yükseltilmiş | `#174D73` / `#1B5A86` | `#FFFFFF` / `#F1F8FD` |
| Metin / yardımcı | `#FFFFFF` / `#DBE7EE`; AA | `#174D73` / `#134A6E`; AA |
| Ana vurgu / üstündeki metin | altın `#FFC83D` / `#0F3A57` | navy `#174D73` / `#FFFFFF` |
| Ödül / çocuk CTA | altın `#FFC83D`, `#0F3A57` yazı | aynı |
| Form sınırı / odak | `#3DA4DC` / `#FFC83D` | `#174D73` / `#174D73` |
| Durum | başarı: onay ikonu; hata: ünlem/çarpı; bekleyen: saat | aynı anlam, temaya göre kontrast |
| Kitap sayfası | `brand.paper` / `brand.paperNight` | kitap içeriği korunur |

Kesin semantik renkler UI paketindeki `semanticThemes` değerlerinden alınır. Ana renkler için
kontrast alt sınırı normal metinde 4.5:1, büyük metin ve arayüz öğelerinde 3:1'dir.
Marka referansı [özgün Li-Nooks](https://li-nooks.com/) ve
[canlı CSS paletidir](https://li-nooks.com/_next/static/css/3d53eb15a98873af.css):
gökyüzü `#16257D / #24339A / #4140B8`, navy `#174D73`, mavi `#3DA4DC`, altın `#FFC83D`,
yumuşak altın `#FFF6DB`. Mavi düğmede beyaz küçük yazı yerine `#16257D` kullanılır.
Özgün yeşil `#22A06B` ve turuncu `#EA792C` dekoratif zemin/işaret içindir;
küçük durum yazıları koyuda açık mavi/altın, açıkta navy semantiklerinden alınır.
Renk hiçbir durumda tek durum işareti değildir: ikon + kısa metin + gerektiğinde şekil kullanılır.
KY/RU/EN gliflerini içeren Nunito başlıkları; yetişkin uzun metinlerinde sistem sans-serif.
Başlık 32/40sp, bölüm 24/32sp, kart 20/28sp, çocuk gövdesi 18/28sp, yetişkin gövdesi
16/24sp, yardımcı metin 14/20sp. Sistem yazı ölçeği en az %200'e kadar test edilir;
buton metni kırpılmaz, ekran gerektiğinde dikey kayar. Kitap görseli içindeki yazı büyütme
ayrı yakınlaştırmayla sağlanır; cihaz font ölçeği raster metni büyütmez.

8dp grid: ekran yatay boşluğu telefonda 24dp (çok dar ekranda 16), tablette 32dp;
kart içi 24dp; öğe arası 8/16/24dp; bölüm arası 32dp. Kart 24dp, giriş 12dp,
chip 999dp yarıçap. Çocukta bütün interaktif hedefler en az 48×48dp, aralarında 8dp.
Gölge tek yumuşak katman; basamaklı/kalın 3D buton ve tahta raf efekti kullanılmaz.

Etkileşimler 160–200ms, modal 240ms. Sürekli yıldız/bulut animasyonu yoktur.
Reduced motion açıkken parallax, ölçek, konfeti ve otomatik hareket kapalıdır;
başarı metni ve statik rozet her zaman görünür. Ses/haptic kullanıcı tercihine bağlıdır;
hiçbir görev bunlara bağlı değildir. Baykuş için yalnız dört gerçek PNG kullanılır:
`Linooks Maskot.png`, `LN_1.png`, `LN2.png`, `Ln3.png`; pozlar mevcut `mascot.ts` eşlemesidir.
Yeni poz adı yeni dosya varmış gibi kullanılmaz. Çocukta karşılama/başarı; veli yüzeyinde
sadece boş durum/başarı anında küçük maskot (80–120dp), veri kartlarında maskot yoktur.

## Navigasyon, güvenlik ve ortak durumlar

### Giriş: orijinal uygulamadaki iki kapı (P10–P12)

S-00b dil seçiminden sonra S-01'de iki eşit ağırlıklı, en az 64dp yüksekliğinde kart bulunur:
**Bireysel Giriş** ve **Öğrenci & Kurum**. Bu karar docs/21'deki orijinal akışı izler;
mevcut Li-Nooks lacivert/mavi/sarı paleti, logo ve gerçek baykuş korunur. İki kapı aynı
ekranda görünür; kurum yolu bireysel kayıt formunun altında gizlenmez.

| Durum | Düzen / eylemler | Boş / hata / offline |
|---|---|---|
| S-01 giriş seçimi | Kısa başlık; Bireysel ve Öğrenci & Kurum kartlarında ikon + açıklama + ileri oku. Dil seçici görünür, geri S-00b'ye döner. | Yalnız oturum kontrolü yüklenir; kartlar hareket etmez. Offline mevcut geçerli oturuma ait indirilmiş içerik yolu ayrı etiketlenir. |
| Bireysel — giriş/kayıt | Giriş Yap / Kayıt Ol sekmeleri; e-posta/kullanıcı adı ve parola; Google, Apple ve E-posta seçenekleri. Kayıt için gereken yetişkin izinleri ve sözleşme alanları korunur. | Alan hataları metin+ikon; iptalde güvenli giriş seçimine dön. OAuth/oturum hatası başarısızlığı gizlemez; offline yeni oturum/kayıt yok. |
| Öğrenci & Kurum — sınıf kodu | Tek erişilebilir sınıf kodu alanı, sınıfı bul eylemi, bireysel girişe geri bağlantısı. Kod bulununca kurum/sınıf adı ve yalnız o sınıfın izinli profil kartları gösterilir. | Kod yok/yanlışsa alan yanında açık mesaj; başka sınıfın profili gösterilmez. Ağ hatasında kod korunur, profil verisi ekrana gelmez; offline yeni sınıf doğrulanmaz. |
| Sınıf profili seçimi | Büyük avatar/ad kartları. Sunucuda PIN koruması bulunmayan, oturumun erişimine açık profil doğrudan içeriğe ilerler. PIN korumalı profilde yalnız o seçim için PIN sheet açılır. | PIN gereksinimi veya sınıf oturumu doğrulanamıyorsa giriş tamamlanmaz. PIN yokluğu için sahte PIN istenmez; PIN hatası deneme sınırıyla gösterilir. |

Kart metinleri: EN **Individual / Students & Educators**; RU **Личный вход / Ученики и
образовательные организации**; KY **Жеке кирүү / Окуучулар жана билим берүү уюмдары**.
Tablet iki kartı yan yana; telefonda alt alta gösterir. Klavye, %200 yazı ölçeği ve ekran
okuyucu sırası başlık → bireysel → kurum → dil/yardım şeklindedir. Odak ve hata açıklaması
her iki kapıda aynıdır; yumuşak klavye sınıfı bul düğmesini kapatmaz.

Sınıf kodu tek başına sunucu yetkilendirmesi veya yetişkin doğrulaması sayılmaz. Profilin
PIN gereksinimi sunucunun mevcut oturum/profil yetki sonucundan alınır; bu şart yeni bir
sözleşme alanı veya endpoint tanımlamaz. Çocuk alanından veli/hesap/ödeme alanlarına geçiş
S-90'ı korur. QA için sınıf kodu ve PIN'siz profil lead'in **sentetik** fixture'ından alınır;
canlı çocuk adı, kullanıcı adı, parola veya profil kimliği bu şartta ve ekran kanıtlarında yer almaz.

Telefon çocuk alanı: 5 sekmeli sabit alt bar, safe-area dahil; seçili sekmede ikon + etiket
+ kapsül zemin. Tablet ≥768dp: solda 80dp rail, içerik en fazla 1120dp. Veli alanında
sakin üst başlık, çocuk seçici ve gerektiğinde sol rail. Geri hareketi her zaman çalışır;
kaydedilmemiş quiz/ses kaydı için onay gerekir. Modal açılınca odak içine taşınır, kapanınca
başlatıcıya döner. Dış klavyede görünür odak, Tab sırası ve Escape/geri ile kapatma vardır.
TalkBack/VoiceOver adları eylemi açıklar; dekoratif maskot ve yıldızlar okunmaz.

Bütün ekranlar şu durum reçetelerini uygular; aşağıdaki tabloda ekran özelindeki içerik belirtilir:

- **Yükleme:** sabit boyutlu skeleton + erişilebilir tek “yükleniyor” durumu; ekran zıplamaz.
- **Boş:** açıklayıcı başlık, sonraki tek eylem, uygun küçük maskot; sıfır sayacı hata gibi sunulmaz.
- **Hata:** ikon + kısa mesaj + tekrar dene; teknik ayrıntı/çocuk bilgisi gösterilmez. Form değeri
  güvenle korunur, parola/PIN ekran dışında kalıcı saklanmaz. Hata özeti odağı ilk hataya taşır.
- **Offline:** üstte bağlantı bandı; yalnız gerçekten indirilen içerik açılır. Yazmalar “bekliyor”
  görünür; sunucuda onaylanmadan coin, satın alma veya yayın başarısı gösterilmez.
- **Erişim yok/oturum süresi:** kullanıcıya uygun giriş/veli kapısı; X-Kid-Id tek başına kimlik sayılmaz.

Çocuk alanında reklam, dış bağlantı ve paylaşım eylemi yoktur. Veli onayı olmadan kişiselleştirme yapılmaz; öneriler yalnız dil/yaş/seviye kurallarıyla hazırlanır. Hesap, ödeme, kayıt izinleri ve dış yönlendirme
S-90 arkasındadır. Gerçek para/coin işlemleri sunucu cevabıyla kesinleşir. Gerçek çocuk verisi
QA görüntülerine alınmaz. Sözleşmelerdeki `{placeholder}` ve 1013 web çeviri anahtarı korunur;
mobil kendi mevcut KY/RU/EN sözlüğünü aynı anlamlarla genişletir.

Zorunlu uygulama güncellemesi varsa tüm roller için ayrı bloklayan kart kullanılır: sürüm gereği, açık güncelle eylemi ve izin verilen çevrimdışı kapsam. Çocuk dış mağaza yönlendirmesi veli kapısı arkasındadır; güncelleme hatasında yanlış başarı verilmez. İsteğe bağlı güncelleme ertelenebilir.

## S — öğrenci ekranları

Her satır ortak yükleme/hata/offline reçetesine ek koşulları belirtir.

| Ekran | Düzen ve bileşenler | Boş / hata / offline |
|---|---|---|
| S-00 Splash | Koyu zemin, merkezde logo; küçük sabit baykuş; safe-area. Oturum kontrolü bitince hedefe geç, gereksiz bekletme yok. | Ağ yoksa mevcut indirilen içerik; oturum yoksa S-01. Sonsuz spinner yok. |
| S-00b Dil | Başlık + KY/RU/EN adlarıyla üç 64dp seçim kartı; seçili onay ikonu; altta 56dp devam. Bayrak tek ayırt edici değildir. | Dil dosyası yoksa mevcut dili koru ve yeniden dene; offline yerel sözlük çalışır. |
| S-01 İki kapılı giriş/profil | Önce Bireysel / Öğrenci & Kurum kartları; bireyselde giriş/kayıt + Google/Apple/E-posta, kurumda sınıf kodu → izinli profil kartları. PIN'siz yetkili profil doğrudan içeriğe; korumalı profil için PIN sheet. | Boş sınıf/profil açıklaması; yanlış kod/PIN alan hatası; profil yetkisi veya PIN gereksinimi belirsizse kapalı; offline yeni doğrulanmamış profil açılamaz. |
| S-10 Ana sayfa | Kısa karşılama, küçük baykuş, coin/streak metinli chip; kaldığın yer büyük kart; bölüm başlığı + yatay kitap kartları; alt bar. | Yeni okuyucuda başlangıç önerisi; boş raf saklanır veya açıklanır; offline indirilenler rafı, sunucu sayacı son güncelleme etiketi. |
| S-11 Sayaç listeleri | Okunan/dinlenen/quiz sekmeleri; başlık yanında toplam; kapak, başlık, tarih ve ilerleme satırları. | Her sekme için ayrı boş mesaj + keşfet; sayfalama hatası mevcut satırları silmez; offline önbellek etiketi. |
| S-12 Keşfet | Arama giriş noktası; dil/seviye/kategori filtre chip'leri; 2 sütun kitap grid, tablette 3–5; kapak altında başlık. | Sonuç yok: filtreleri temizle; filtre hatasında eski sonuç + tekrar dene; offline filtre yalnız yerel indirilmiş kitaplara uygulanır. |
| S-13 Arama | Geri + 48dp arama; son/sık aramalar çocuk verisi paylaşmadan yerel; sonuçlarda kitap/sözcük bölümleri. | Boş sorgu yardım metni; sonuç yok mesajı; sorgu hatası tekrar dene; offline arama indirilmiş katalogla sınırlı etiketi. |
| S-14 Kitap | Üstte geri; kapak + dil/seviye/yaş; başlık/yazar; açıklama; okuyarak/dinleyerek başla; quiz varsa bilgi chip'i. Tablet 2 kolon. | Eksik görsel nötr kapak; bulunamayan kitap geri/keşfet; ses yoksa dinleme pasif ve açıklamalı; offline indirilmemiş kitap başlatılamaz. |
| S-15 Okuyucu telefon | Kitap görseli ana alan; sol/sağ %30 dokunma bölgeleri; orta %40 kontrol görünürlüğü; alt safe-area bar: önceki, sayfa/sayı, sonraki, oku/dinle modu. Ayar sheet: mevcut anlatıcı/izinli ebeveyn sesi, 0.5–2× hız, ses düzeyi, uyku zamanlayıcısı ve gece/kağıt. Kelime dokunması S-16 sözlük; ses vurgusu HighlightMark zamanlarına göre, eksik işarette statik metin. | İlk/son sayfa sınırı disabled; resim hatası sayfa bazlı tekrar; signed URL yenileme yüklemesi; offline yalnız hazır sayfalar, ilerleme bekleyen durumu. |
| S-15t Okuyucu tablet | Yatayda iki sayfa; ortada cilt boşluğu; çakışmayan dokunma bölgeleri; toolbar en fazla 960dp; dikeyde tek sayfa. Klavye okları. | Eksik ikinci sayfa boş kağıt, sahte sayfa yok; rotasyonda mantıksal mevcut sayfa korunur; hata/offline telefonla aynı. |
| S-16 Sözlük | Okuma üstünde modal sheet: kelime, telaffuz, görsel, açıklama; 56dp dinle ve kaydet; kapat; odak tetikleyici kelimeye döner. | Açıklama yok: bulunamadı + kapanış; ses hatası metni korur; offline yerel kelime varsa göster, yoksa bağlanınca dene. |
| S-17 Kitap sonu | Baykuş + “tamamladın”; süre/sayfa özeti; quiz varsa ana CTA, yeniden oku ve rafa dön ikincil. Coin ancak API onayıyla. | Ödül beklerken “hesaplanıyor”; hata tekrarı ikinci ödül üretmez; offline okuma kaydı bekliyor, quiz indirilmişse açılır. |
| S-20 Mağaza | Coin bakiyesi üstte; avatar/duvar kağıdı sekmeleri; 2–4 sütun ürün; fiyat/owned/locked ikon+metin; coin dahil bütün satın alma eylemleri S-90 arkasındadır. | Boş koleksiyon açıklaması; bakiye hatasında satın alma kapalı; offline owned envanteri görüntülenir, işlem yapılmaz. |
| S-21 Satın alma | S-90 doğrulamasından sonra modal: ürün büyük, coin fiyatı, bakiye sonrası tutar, onay ve iptal eşit erişilebilir. Çift dokunmayı pending kilidi engeller. | Yetersiz bakiye metin+ikon; stok/işlem hatası yeniden dene; offline onay pasif, başarı varsayılmaz. |
| S-30 Mesajlar | Başlık + okunmamış sayısı; konu, tarih, kısa önizleme; okunmamış nokta yanında erişilebilir etiket. | Mesaj yok küçük maskot; yükleme hatası listeyi korur; offline cached mesajlar son güncelleme bilgisi. |
| S-31 Mesaj detay | Geri + konu/tarih/gönderen; okunaklı 18sp gövde; yalnız güvenli dahili eylemler. | Silinmiş mesaj geri bağlantısı; offline gövde varsa oku, yoksa tekrar dene. |
| S-40 Profil | Avatar/ad/seviye, küçük başarı özeti; rozet/envanter/kelimelerim/ayarlar satırları; veli alanı kilit ikonuyla. | Yeni profilde ilerleme daveti; sayaç hatasında gizle ve yeniden dene; offline son doğrulanmış değerler. |
| S-41 Rozetler | Kazanılan ve kilitli ayrımı ikon+başlık; 3 sütun grid; detay sheet kazanma koşulu/tarihi. | Henüz rozet yok olumlu keşfet CTA; offline earned cache; bekleyen ödül kazanılmış gösterilmez. |
| S-42 Envanter | Avatar/duvar kağıdı tabs; owned ürünler, aktif işareti ve “kullan”; seçim anında önizleme. | Sahip olunan ürün yok mağaza CTA; equip hata eski seçime dönüş; offline önizleme mümkün, sunucu seçimi bekliyor etiketi. |
| S-43 Ayarlar | Dil, büyük yazı, okuma/gece teması, ses/haptic ve reduced-motion takip seçenekleri; her satır etiketli. | Yerel seçenekler offline çalışır; hesap ve izin değişiklikleri S-90'a gider; ayar hatası önceki güvenli değer. |
| S-44 Kelimelerim | Arama + kelime kartları, anlam ve ses; detay S-16. | Hiç kelime yok okuyucuya yönlendir; offline indirilen tanımlar; silme hatası geri al. |
| S-50 Sınıfa katıl | Sınıf kodu tek alan (görsel gruplama, erişilebilir tek değer), onay; sonra kurum/sınıf önizleme. | Kod bulunamadı alan hatası; onay bekliyor rozet; offline gönderim yok; onaysız sınıfa kaydolmuş gösterilmez. |
| S-90 Veli kapısı | Çocuk sayfasını örten modal; yetişkin PIN/parola; kapat; gerçek doğrulama. Matematik sorusu üretim doğrulaması sayılmaz. | Yanlış kod ve rate limit metni; offline ayrıcalık açılamaz; iptal/geri önceki çocuk ekranına döner. |

## Q — quiz akışı

| Ekran | Düzen ve bileşenler | Boş / hata / offline |
|---|---|---|
| Q-01 Giriş | Kitap adı/kapak küçük; soru sayısı, toplam puan, açıklama; baykuş; 56dp başla; çıkış ikincil. | Quiz yoksa kitap sonuna dön; önkoşul hatası açıkla; offline yalnız quiz/cevap gönderme yetkisi destekliyorsa açılır, sunucu notu vaat edilmez. |
| Q-02 Soru | Üstte geri/çık; ilerleme noktaları + “soru x/y”; soru 24sp; 4 adet min56dp şık veya doğru/yanlış iki kart; seçim ardından onay; cevap/sonuç durumu ikon+metin ve devam. Üretimde yalnız seçim ve bekleyen durum gösterilir; mevcut sözleşme doğruluğu ancak tamamlanmış attempt sonucunda bildiriyorsa soru bazında tahmin yapılmaz. Anlık doğru/yanlış yalnız açıkça sentetik demo değerlendirmesinde veya lead tarafından sağlanan doğrulama yanıtıyla açılır. | İki kez cevap önlenir; yanlışta utandırıcı dil yok; ağ hatasında seçim korunur ve tekrar gönder; offline sonuç sunucu onayına kadar bekler. Doğru cevaplar önceden payload'da ifşa edilmez. |
| Q-03 Sonuç | Skor ve 0–3 yıldız (erişilebilir sayı); doğru/toplam; kazanılan coin ve rozet alanı; 200ms küçük başarı hareketi; rafa dön + tekrar çöz. | Ödül beklerken pending; başarısız yanıt retry idempotent; offline yeni skor/yıldız/coin üretilmez; yalnız daha önce sunucuda onaylanmış sonuç son güncelleme etiketiyle gösterilebilir. Soru bazlı doğru cevap bilgisi sözleşmede yoksa sonuç ekranında uydurulmaz. Reduced-motion statik rozet. |

## P — veli ekranları

Yetişkin yüzeylerinde varsayılan açık tema, lacivert başlık/rail, sakin sınırlar;
koyu tema aynı semantik token'larla sağlanır. Animasyon, coin patlaması veya dev maskot yoktur.

| Ekran | Düzen ve bileşenler | Boş / hata / offline |
|---|---|---|
| P-10 Veli ana | Çocuk seçici; haftalık 3–4 StatCard; son etkinlik listesi; ses kaydı/limit/abonelik hızlı eylemleri. Tablet 2 kolon. | Çocuk yok P-11 CTA+küçük maskot; kısmi stat hatası bölgesel retry; offline salt okunur son veriler. |
| P-11 Çocuk ekle/düzenle | 2–3 alanlı form grupları: ad/doğum yılı, ücretsiz avatar, seviye, PIN; kaydet alt stickybar; ekranda parola görünmez. | Alan bazlı shared Zod hata; ücretli avatar izinsiz seçilemez; offline taslak yalnız hassas olmayan değerler, PIN saklanmaz. |
| P-12 Çocuk ilerleme | Dönem filtresi; okunma/dinleme/quiz StatCard; günlük grafik + tablo alternatifi; son kitaplar; sınıf. | Etkinlik yok sıfır ve davet; grafik hatası tabloyu korur; offline timestamp ve yazma eylemleri kapalı. |
| P-20 Ses kitap seçimi | Kapaklı liste + dil/seviye filtreleri, her satır kayıt durumu; kitap seçince sayfalar. | Uygun kitap yok açıklama; indirilmemiş sayfalar offline kaydedilemez; mikrofon izni bu aşamada gereksiz istenmez. |
| P-21 Hazırlık | Sayfa aralığı seçimi; mikrofon izni ve kısa ses testi; sessiz ortam bilgisi; kulaklık önerisi; min56dp kayda başla. | İzin reddi ayarlara açıklamalı eylem; kesinti/arama kayıt durdurup korur; offline cihazda güvenli geçici dosya, otomatik public paylaşım yok. |
| P-22 Kayıt | Sayfa görseli/metni; dalga ve süre; min64dp kayıt/duraklat/devam; önceki/sonraki sayfa; bu sayfayı yeniden kaydet; kayıt ikonu + metin. | Ses yok kayıt CTA; bozuk dosya tekrar kaydet; offline yerel önizleme mümkün, yükleme bekliyor. |
| P-23 Dinle/onayla/yükle | Sayfa bazlı dinle/yeniden kaydet/sil listesi; yalnız çocuğa görünür gizlilik notu; onayla ve yükle; sayfa bazlı yükleme ilerlemesi; başarıda küçük maskot. | Kısmi başarısızlık yalnız başarısız sayfaları tekrarlar; offline kuyruk etiketi; sunucu onayından önce başarı veya kullanılabilir denmez. |
| P-30 Süre sınırı | Günlük dakika seçici, uyku aralığı, günler; saat dilimi; mevcut politika özeti; kaydet. Süre/uyku sınırında çocuk sesi ve okuma durur; sakin tam ekran süre doldu kartı, kapanan içerik yerine rafa/izinli offline alana dön; uzatma yalnız S-90 veli doğrulamasıyla. | Varsayılan limitsiz açıkça belirtilir; çakışma inline; offline son politika uygulanır, yeni politika sunucu onayı bekler. |
| P-40 Abonelik | Mevcut plan, bitiş/yenileme durumu; UpgradeOptions kartları; özellikler; doğrulanmış fiyat varsa göster; ebeveyn onayı; mağaza satın alımlarını geri yükle ve varsa geçerli plan kodu kullan ayrı eylemler. | Fiyat yoksa “yakında”, sayı uydurulmaz; ödeme hatası güvenli retry; offline satın alma/plan değiştirme yok; mock işlem gerçek Premium açmaz. |
| P-50 Veli ayarları | Profil/dil/tema/izinler, destek, oturum ve gizlilik satırları; hassas işlemler ayrı onay. Verileri indir ve çocuk profilini/verileri sil talepleri: yeniden veli doğrulaması, kapsam özeti, açık son onay, sunucu yanıtına kadar bekliyor; işlem sonucu erişilebilir bildirim. | Eksik profil alanları düzenlenebilir; offline yerel dil/tema; oturum iptali ve veri talepleri bağlantı gerektirir, gizli başarı yok. |

## Tablet, yön ve tamamlanma ölçütleri

Telefon 320/390/430dp, tablet 768/1024dp ve landscape test edilir. Safe-area ve sanal
klavye CTA'yı kapatmaz. Kitap tek/çift sayfa geçişi ilerlemeyi sıfırlamaz. Listeler iki
kolona geçse de okuma/odak sırası satır satırdır. Sheet genişliği tablette en fazla 560dp;
form metni en fazla 65 karakter satır uzunluğundadır. Katlanabilir ekranlarda hinge içerik ve CTA kesmez; iki panel menteşenin iki tarafına yerleşir veya tek panel kompakt düzenine döner. iPad çoklu pencerede cihaz adına değil kullanılabilir genişliğe göre yeniden akış; 320dp minimumda yatay sayfa kaydırması yerine tek sayfa.

Lead kabul kontrolü: P10 iki kapı → P11 sınıf kodu ve yetkili PIN'siz profil → P12 bireysel
giriş/kayıt ve Google/Apple; ayrıca bütün S/P/Q rotaları, KY/RU/EN, %200 yazı ölçeği, iki tema,
TalkBack/VoiceOver, harici klavye, reduced motion, offline, boş veri, API hatası, oturum
süresi, PIN deneme sınırı; yanlışlıkla satın alma/çift ödül/ses kaybı olmamalı. Gerçek
çocuk bilgisi olmadan 390/768dp ekran kanıtı alınır. Bu dosya yalnız tasarım tarifidir;
mobil kod veya sözleşme değişikliği içermez.
