# 24 — Uygulama UI/UX Referansı (PDF — yeni uygulamanın hedef görünümü)

**Kaynak:** `/Users/ademtknmac/Desktop/li-nooks ekran/Linooks_UI_UX_AI_Reference.pdf`
(25 sayfa, 22 ekran: UI-01…UI-22). Repoya alındı:

| İçerik | Konum |
|---|---|
| Sayfa görselleri (25 PNG) | `docs/design-ref/pdf/page-01…25.png` |
| Ham ekran görüntüleri (22 PNG) | `docs/design-ref/screens/` |
| Tam metin (ekran notları + kabul ölçütleri) | `docs/design-ref/reference-text.txt` |

> Uygulamanın hedef görünümü bu referanstır: "Yapılacak uygulama buna benzemeli."

## 1) Görsel sistem (PDF s.2)
- **Mavi-mor gece gökyüzü**, bulut ve yıldızlar; **Akşumkar maskotu** (baykuş karakteri).
- **Beyaz, yuvarlatılmış kartlar**; **koyu mavi ana işlem düğmeleri**, **açık mavi ikincil** seçenekler.
- **Alt menü:** Browse · Search · öğrenci avatarı · My Library · Assignments.
- Ortak bileşenler: giriş kartı, kitap kartı/rafı, alt gezinme, profil alt paneli, rozet kutlaması,
  rozet ayrıntısı, durum etiketi, liste/boş durum, tarih seçimi.
- Renk/yazı tipi/boşluk değerleri **merkezi tasarım değişkenlerinde** (packages/ui tokens).

## 2) Ekran kataloğu (UI-01…UI-22)
| # | Ekran | İçerik |
|---|---|---|
| UI-01 | Karşılama | Logo, Akşumkar, dil, Login, Students & Educators |
| UI-02 | Hesap girişi | Kullanıcı adı/e-posta, şifre, görünürlük, Sign In / Create Account / Back |
| UI-03 | Sınıf kodu | Class Code + örnek, Join Classroom, Back |
| UI-04 | Profil seçimi | Sınıf bilgisi, öğretmen kartı, öğrenci avatarları, kilit, Logout |
| UI-05–08 | Rozetler (5/10/20/50 sayfa) | Tek kutlama bileşeni; maskot + rozet + "Awesome!" |
| UI-09 | Ana sayfa | Karşılama, bildirim/ayar, öne çıkan afiş, Popular Categories, New Books |
| UI-10 | Öneri rafı | Yatay kitap rafı, ileri ok, ortak alt menü |
| UI-11 | Kitap arama | Arama, Trending Searches, konu etiketleri |
| UI-12 | Profil hızlı menüsü | Alt panel: My Profile / Settings (UI-21 ile ortak) |
| UI-13 | Öğrenci profili | Avatar, Customize, Switch Profile, Books Finished, Hours Read, Pages Flipped, sınıf, rozetler |
| UI-14 | Rozetler + okuma geçmişi | 5/10/20/50/100 + Quiz Master; tablo: kitap, tarih, süre, sayfa |
| UI-15 | Rozet ayrıntısı | Açıklama, Requirement, Earned, Got it! |
| UI-16 | Günlük okuma kaydı | Tarih başlığı, gün okları, boş durum |
| UI-17 | Avatar özelleştirme | Büyük önizleme, yatay seçenekler, Update |
| UI-18/19 | Kitaplık | Recently Read / Favorite Books / Downloaded; kapak, ilerleme %, tarih (tek ekran) |
| UI-20 | Ödev listesi | Sayaçlar (Toplam/Completed/In Progress/Pending/Overdue), filtre, teslim tarihi |
| UI-21 | Ödevden profil menüsü | UI-12 ile aynı panel, bağlam korunur |
| UI-22 | Ayarlar | Language (EN/RU), Help, Mailbox, About/Check Update |

## 3) PDF'in istediği kalite kuralları (s.25)
1. **Önce analiz:** mevcut kod/teknoloji/ bileşenleri incele, sonra değiştir.
2. **Planla:** ekranları ortak bileşenlerle eşle (UI-05–08 tek; UI-12/21 tek; UI-18/19 tek).
3. **Kalite:** mobil + tablet yerleşimi, güvenli alanlar, taşma, kontrast, geri/çıkış, modal kapatma,
   boş/hata durumları, profil veri izolasyonu, tarih formatları testleri.
4. **Dil:** EN/KY/RU ayrı gereksinim (kaynakta yalnız EN/RU var; **KY eklenmeli**).
5. **Teslim:** her ekran için durum + değişen dosyalar + test sonuçları + açık kararlar.
6. **Kabul:** her referans ekran karşılanır veya gerekçeli birleştirilir; işlevler testle doğrulanır;
   eksikler açıkça raporlanır.
7. **Yasak:** örnek öğrenci verilerini sabit kodlama; UI-20'deki **Invalid Date / 1970** hatasını
   tekrarlama.

## 4) Bizim ekranlarla eşleme
| Referans | Bizim uygulama | Not |
|---|---|---|
| UI-01/02/03/04 | `/` (iki kapı) + `/login-individual` + `/login-class` + profil seçimi | Mevcut iki kapılı akış referansla uyumlu; görsel yenilenecek |
| UI-05–08, UI-15 | Quiz sonucu + rozetler | Mevcut coin/rozet animasyonu temel alınır |
| UI-09/10/11 | `(kid)/home` + `explore` | Raf ve arama bileşenleri |
| UI-12/21 | Profil alt paneli | Tek ortak bileşen |
| UI-13/14/16/17 | `(kid)/profile` + rozetler + okuma geçmişi | İstatistikler API'den |
| UI-18/19 | Kitaplık (yeni ekran gerekir) | Recently/Favorite/Downloaded sekmeleri |
| UI-20 | Ödevler (yeni ekran gerekir) | Öğretmen atamaları öğrenci tarafında |
| UI-22 | Ayarlar | EN/KY/RU, yardım, güncelleme |

**Not:** PDF'te kitap okuyucu, ses, quiz akışı, kayıt, öğretmen/admin panelleri, abonelik YOK
(s.2 kapsam sınırı). Bunlar bizim mevcut tasarım/spec'lerimize göre yapılır.
