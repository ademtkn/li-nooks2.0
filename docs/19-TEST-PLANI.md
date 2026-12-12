# 19 — Test planı ve Hafta 6 sonucu

**Tarih:** 12 Aralık 2026 (Cumartesi). Kod değişmedi. Yalnız bu dosya ve `docs/bugs.md`.

**Ortam:** mobil web `http://127.0.0.1:8082` (390×844), admin `http://127.0.0.1:8081`, web `http://127.0.0.1:3000`, API `http://127.0.0.1:3001` (`GET /api/v1/health` → `{"status":"ok"}`).

**Karşılaştırma:** `docs/24-DESIGN-REFERENCE.md` ekran kataloğu (UI-01…UI-22). PDF sayfa görselleri bu turda piksel piksel açılmadı. Kanıt: `docs/qa/2026-12-12/`.

Durum sözleri: **var** ekran duruyor, **kısmi** bir bölümü duruyor, **eksik** rota veya içerik yok, **farklı** duruyor ve katalog metninden ayrışıyor.

## 1) Mobil web — UI-01…UI-22

| # | Katalog | Sonuç | 12 Aralık gözlemi | Kanıt |
|---|---|---|---|---|
| UI-01 | Karşılama: logo, Akşumkar, dil, Login, Students & Educators | kısmi, farklı | `li-nooks`, maskot, "Oku · Dinle · Keşfet", iki kapı "Bireysel Giriş" / "Öğrenci & Kurum (ör. 1111)", altta "Ebeveynim". Dil ayrı ekranda | `m-doors.png` |
| UI-02 | E-posta, şifre, görünürlük, Sign In / Create Account / Back | kısmi | "Giriş Yap", E-posta, Şifre, "Hesabın yok mu? Kayıt ol", Google ile devam, Apple ile devam. Görünürlük anahtarı ve Back bu karede yok. OAuth düğmelerine basılmadı | `m-individual.png` |
| UI-03 | Class Code, örnek, Join Classroom, Back | kısmi | Kod `1111` yazıldı, Devam ile sınıf kartı açıldı | günlük `CODE 1111` |
| UI-04 | Sınıf, öğretmen kartı, öğrenciler, kilit, Logout | kısmi | "4A · Greenwood Elementary", Ada's, "9 yaş · şifresiz giriş", "Farklı kod gir". Öğretmen kartı, kilit ikonu ve Logout yok | `m-ada.png` |
| UI-05–08 | 5/10/20/50 sayfa kutlaması, maskot + rozet + "Awesome!" | eksik | `/quiz/1` → `/home`. "Awesome!" gövdede yok | `m-missing-routes.png` |
| UI-09 | Karşılama, bildirim/ayar, afiş, Popular Categories, New Books | kısmi, farklı | "Hello, Ada!", zil 2, Continue reading, The Turnip 6/11, Books read 12, Listened 12, Quizzes 12, Day streak 5, "Seviyene göre", "Popüler". Popular Categories ve New Books etiketleri yok | `m-home.png` |
| UI-10 | Yatay raf, ileri ok, ortak alt menü | kısmi, farklı | Yatay emoji rafı var. Alt menü Home · Explore · Store · Messages · Profile. İleri ok doğrulanmadı | `m-home.png` |
| UI-11 | Arama, Trending Searches, konu etiketleri | kısmi | Explore "Reading Room", L1–L4, Hayvanlar, Bilim, Masallar, Doğa, Spor, Sanat. Arama kutusu ve Trending Searches bu ekranda yok | `m-explore.png` |
| UI-12 | Alt panel: My Profile / Settings | eksik | Profil alt paneli açılmadı | — |
| UI-13 | Customize, Switch Profile, Books Finished, Hours Read, Pages Flipped, sınıf, rozetler | kısmi | Ada, Seviye L2, 250, 5 gün. Liste: Rozetlerim, Envanterim, Kelimelerim, Ayarlar, Yardım, Ebeveyn Alanı | `m-profile.png` |
| UI-14 | 5/10/20/50/100 + Quiz Master, okuma tablosu | eksik | Rozet tablosu yok. `/badges` gövdesi boş | rota dökümü |
| UI-15 | Requirement, Earned, Got it! | eksik | Ayrıntı ekranı yok | — |
| UI-16 | Günlük okuma, gün okları, boş durum | eksik | Ekran yok | — |
| UI-17 | Avatar önizleme, seçenekler, Update | eksik | Ekran yok | — |
| UI-18/19 | Recently Read / Favorite Books / Downloaded | eksik | `/library` adreste kaldı, gövde boş. Üç sekme metni yok | rota dökümü |
| UI-20 | Total / Completed / In Progress / Pending / Overdue, filtre, teslim tarihi | eksik | `/assignments` → "Unmatched Route / Page could not be found." Sayaç yok. "Invalid Date" ve "1970" tarandı, gövdede yok | rota dökümü, `FLAGS none` |
| UI-21 | Ödev bağlamında UI-12 paneli | eksik | Ödev ekranı olmadığı için panel yok | — |
| UI-22 | Language EN/RU, Help, Mailbox, About/Check Update. Proje KY ister | kısmi | `/lang`: "Til · Язык · Language", Кыргызча, Русский, English. `/settings` eşleşmeyen rota. Help, Mailbox, About, Check Update yok. Profilde Ayarlar ve Yardım satırları duruyor | `m-lang.png` |

Geçen çocuk kapısı: iki kapı → `1111` → Ada's şifresiz → `/home` rafları. Sekme adresleri değişti: `/explore`, `/store`, `/messages`, `/profile`. Store metninde "🪙 250" ve "Premium Avat" geçiyor. Mesaj sekmesinin ayrı içeriği üst üste binen gövde nedeniyle ayrı doğrulanmadı.

## 2) Admin 8081 ve API 3001

Oturum açıktı. `/books/1/edit` "Demo Admin" ile geldi.

| Akış | Gözlem | Kanıt |
|---|---|---|
| TTS | Adım 3 açık. Kart, stub'ın yaklaşık 1 sn sentetik ton ürettiğini, metni okumadığını ve gerçek Polly çağırmadığını yazıyor. Bağlantı formu: "API yönetici kullanıcı adı" / "Parola" / "API yöneticisini bağla". Yerel boş durum: "Henüz sayfa yok. Ses için önce adım 2'de sayfa ekleyin." "Tüm sayfaları seslendir" ve "Toplu ses yükle" duruyor. Dosyaların sunucuya gitmediği yazılı | `a-tts.png` |
| TTS hata | `not-a-user` gönderildi. Düğme "Bağlanıyor...", parola maskeli. Uyarı cümlesi kayda geçmedi | `a-tts-error.png` |
| Mağaza | API modu. "3 ücretsiz ve 13 ücretli özgün avatar." Bağlantı formu duruyor. Sayaçlar Toplam 0, Ücretsiz/ücretli 0/0, Aktif 0. Boş tablo: "API hesabı bağlandığında mağaza yüklenir." Yeni ürün ve filtrelerle kayıt oluşturulmadı. `zzz-no-such-item` aramasında "eşleşen ürün yok" cümlesi doğrulanmadı | `a-store.png` |
| Rapor | Örnek Kasım tablosu ve "canlı raporlama henüz bağlı değil." Satırlar ve toplam kitap 45, sayfa 630. "Satır yok." tetiklenmedi | `a-reports.png` |

Oturumsuz API:

| İstek | Sonuç |
|---|---|
| `GET /api/v1/health` | 200 `{"status":"ok"}` |
| `GET /api/v1/plans` | 200. Kayıt: id 1, "Synthetic demo individual (KGS)", fiyat 1, KGS, 30 gün |
| `GET /api/v1/admin/store-items` | 401 UNAUTHENTICATED |
| `GET /api/v1/admin/books/1/pages/tts` | 404 NOT_FOUND |
| `POST /api/v1/admin/books/1/pages/tts` | 401 UNAUTHENTICATED |
| `GET /api/v1/reports` | 404 NOT_FOUND |
| `POST /api/v1/reports/export` | 401 UNAUTHENTICATED |

TTS kuyruğa alma ve mağaza oluşturma/güncelleme/silme bu turda bir API oturumu ile yapılmadı.

## 3) Kritik regresyon

| Parça | Sonuç |
|---|---|
| Mobil iki kapı, 1111, Ada's şifresiz, raflar | Geçti. `m-doors.png`, `m-ada.png`, `m-home.png` |
| Çocuk kitap → okuyucu → quiz → rozet | Kaldı. `/book/1` ve `/quiz/1` → `/home`. B-04 |
| Web öğretmen girişi | Bu turda `/dashboard` doğrulanmadı. `/login?lang=en` sonrası adres `/login`, gövde pazarlama kahramanı ("YOUR NEXT CHAPTER"). Form doldurma sonucu kayda yazılmadı |
| Web çocuk kapısı `/kid?lang=en` | Sayfa açıldı: "Connected library", "Hi! Ready to read?", Individual / Students & Educators, Parent sign-in formu, Continue, Continue with Google. Form gönderilmedi | `w-kid.png` |
| Web fiyat `/pricing?lang=en` | "Connected plan preview", "No money is charged and no real FinansLine transaction is created.", "Sign in to manage access", "Loading plans...". "Review Premium" eşleşmedi. Checkout adımı tamamlanmadı | `w-pricing.png` |
| Admin panel | Kitap stüdyosu, mağaza ve rapor sayfaları açıldı | `a-tts.png`, `a-store.png`, `a-reports.png` |
| API sağlık ve plan listesi | Geçti | yukarıdaki tablo |

## 4) Bulgu özeti

| # | Önem | Durum |
|---|---|---|
| B-02 Book Studio adım 3 açık, 4 ve 5 şeritte | kapanış | kapandı |
| B-04 Kitap ve quiz ana sayfada | Kritik | açık |
| B-03 Emoji raf, kutlama açılmadı | Orta | açık |
| B-14 Kitaplık, ödev, rozet ekranları yok. Invalid Date görünmedi | Orta | açık |
| B-16 Admin raporu örnek, `GET /reports` 404 | Orta | açık |
| B-01 OAuth / ödeme / API yazma oturumu | Orta (önceki kapsam) | açık. Bu turda kapanmadı |
| B-15 Alt menü ve kapı metinleri | Düşük | açık |

## Haftalık özet — 12 Aralık 2026

Hafta 6 kapanış testi Cumartesi günü koşuldu. `docs/19` bu turda yeniden yazıldı.

Mobilde iki kapılı giriş, sınıf kodu 1111 ve Ada's şifresiz akış ana sayfaya kadar geçti. Katalogdaki 22 ekrandan karşılama, hesap formu, sınıf kartı, ana raf, konu ızgarası, profil listesi ve üç dilli dil ekranı kısmen duruyor. Kitaplık, ödev sayaçları, rozet geçmişi, rozet kutlaması, günlük kayıt, avatar düzenleme ve ayarlar rotası eksik. Ödev tarihi hatası (Invalid Date / 1970) ekrana çıkmadı. Kitap ve quiz adresleri ana sayfaya düştüğü için çocuk okuma akışı kritik açık (B-04).

Adminde ses adımı açık ve stub olduğu yazılı. Yerel kitapta sayfa yok. Mağaza API hesabı bağlanmadan 0 ürün gösteriyor. Raporlar örnek Kasım verisi ve canlı raporun bağlı olmadığı cümlesi. API ayakta. Plan listesi 200. Mağaza listesi ve rapor dışa aktarma oturum istiyor (401). TTS okuma yolu 404, TTS yazma yolu 401.

Webde çocuk kapısı ve fiyat önizlemesi açıldı. Ücret alınmadığı cümlesi fiyat sayfasında duruyor. Öğretmen paneli, ebeveyn formunun gönderimi ve checkout adımı bu turda yeniden doğrulanmadı.

Açık iş: B-04 ve B-14 (DeepSeek), B-16 ve B-01 (Codex), B-03 ve B-15 (DeepSeek). B-02 kapandı.
