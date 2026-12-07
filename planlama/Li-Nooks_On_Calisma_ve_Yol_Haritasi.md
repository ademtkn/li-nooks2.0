# Li-Nooks (Fêri) — Ürün İncelemesi, Ön Çalışma ve Yol Haritası

**Hazırlanma tarihi:** 6 Aralık 2026
**Kapsam:** li-nooks.com (web + iOS/Android uygulamaları), Directus yönetim paneli, orijinal PDF ön çalışması, güncel rakip uygulamalar ve pazar verileri.

---

## 1. Yönetici Özeti

li-nooks, çocuklar için çok dilli (İngilizce, Rusça, Kırgızca) dijital kitap okuma platformudur. Aynı ekibin Irak/Kürdistan pazarındaki kardeş ürünü **Fêri** (ferikids.app) üzerinden evrilmiştir. Ürün dört rolü hedefler: **öğrenci/veli, öğretmen, kurum yöneticisi (müdür yardımcısı) ve platform admini.**

İnceleme sonunda net tablo şudur:

- **Altyapı sağlam ama yanlış kullanılmış:** Web tarafı Next.js, veri/API katmanı Directus 11.4 (headless CMS), içerik dosyaları 3 farklı AWS S3 bucket'ında. Mobil uygulamalar (iOS "Fêri: Stories & Reading" v1.4.1, Android `com.ferikids.app`) mağazalarda yayında.
- **Güvenlik acil durumda:** Öğretmen, kurum ve veli şifreleri **düz metin** olarak saklanıyor ve **herkese açık** olarak okunabiliyor; kurum girişi şifre karşılaştırmasını tarayıcıda yapıyor; öğretmen girişinde "token" sabit `"authenticated"` metninden ibaret; public rol neredeyse tüm koleksiyonlarda **tam CRUD** yetkisine sahip. Çocukların adı, yaşı, fotoğrafı, okuma geçmişi, veli ses kayıtları ve quiz cevapları internetten herkes tarafından görüntülenebiliyor. App Store'da "Data Not Collected" beyanı var — bu gerçeklikle çelişiyor.
- **İçerik çok ince:** Toplam **7 kitap** var (web sitesi "500+ kitap" iddia ediyor), bunların 10 sayfasında sesli okuma mevcut, 4 quiz ve 6 rozet var. Kütüphane, ürünün en büyük açığı.
- **PDF'deki gereksinimlerin çoğu eksik:** Coin/puan sistemi, mesajlaşma, raporlama ekranları, sınıf/öğrenci yönetim araçları, öğrencinin web'den erişimi, seviye (level) kavramı, satın alma akışı gibi başlıklar ya yok ya da çok temel durumda.
- **Pazar fırsatı gerçek ve büyüyor:** Küresel çocuk dijital okuma pazarı 2025'te ~4,8 milyar USD'nin üzerinde; oyunlaştırılmış okuryazarlık uygulamaları segmenti 2034'e kadar ~23 milyar USD'ye gidiyor. Kırgızistan hükümeti Kırgızca çocuk içeriği ve uygulamaları için ek **222 milyon som** bütçe ayırdı — li-nooks için doğrudan iş birliği/hibe fırsatı var.

**Önerilen strateji:** Mevcut yığın (Directus + Next.js + mobil) korunarak **kademeli yeniden yapılandırma**: önce 1-2 haftalık acil güvenlik operasyonu, sonra içerik ve öğrenci deneyimi, ardından öğretmen/kurum panelleri, oyunlaştırma ve ödeme. PDF'deki tüm gereksinimlerin karşılanması 2 geliştirici + içerik ekibiyle kabaca **6-9 ay** sürer.

---

## 2. Ürünün Amacı ve Roller

Verilen girişler ve PDF, ürünün dört katmanlı bir eğitim ekosistemi olduğunu gösteriyor:

| Rol | Giriş Noktası | Görevler |
|---|---|---|
| **Öğrenci (çocuk)** | Mobil uygulama (iOS/Android) — PDF'e göre web'den de olmalı | Kitap okuma/dinleme, quiz çözme, coin kazanma, karakter/arka plan özelleştirme, mesajları görme |
| **Veli** | Mobil uygulama (parent hesabı) | Çocuk profilleri oluşturma, kendi sesiyle kitap seslendirme, okuma takibi, süre sınırları, abonelik |
| **Öğretmen** | li-nooks.com/login → /dashboard | Sınıf yönetimi, ödev (kitap) atama, quiz, istatistik/rapor, öğrenci sıralaması, mesajlaşma |
| **Kurum (müdür yardımcısı)** | li-nooks.com/login-deputy → /deputy-dashboard | Okul istatistikleri, sınıf/öğretmen yönetimi, dil atamaları, okul raporları, mesajlaşma |
| **Admin (platform)** | feri.li-nooks.com/admin (Directus Studio) | Kütüphane yönetimi, kurum yönetimi, araçlar (yazar/yayınevi/kategori/seviye/dil/duvar kağıdı/karakter/coin), wallet, raporlama, satış |

---

## 3. İnceleme Kapsamı ve Yöntem

1. **PDF ön çalışması** ("Kitap okuma programı.pdf", 4 sayfa) tam metin olarak çıkarılıp gereksinim listesi çıkarıldı.
2. **Canlı sistem incelemesi:** li-nooks.com sayfaları ve JavaScript paketleri (API uçları, giriş akışları), feri.li-nooks.com Directus API'si (`/server/info`, koleksiyonlar, alanlar, roller, politikalar, izinler, kayıt sayıları). Verilen üç hesap kullanılarak **salt okunur** doğrulamalar yapıldı; hiçbir veri değiştirilmedi.
3. **Mağaza incelemeleri:** App Store (v1.4.1) ve Google Play listeleri.
4. **Rakip ve pazar araştırması:** Epic!, Raz-Kids/Kids A-Z, Reading Eggs, Khan Academy Kids, Readmio, Vooks, Ello, Свет, Beanstack/BoomReader vb. ile pazar büyüklüğü verileri.

> **Not:** Mobil uygulamanın kaynak koduna erişimim olmadığı için mobil taraf bulguları mağaza listeleri, web/API davranışı ve backend şemasından çıkarılmıştır. "Flutter" ifadesi PDF'den gelir; uygulamanın gerçek çatısı ekipten doğrulanmalıdır.

---

## 4. Mevcut Sistem Envanteri

### 4.1 Altyapı ve Teknolojiler

| Katman | Teknoloji | Durum |
|---|---|---|
| Web (pazarlama + paneller) | Next.js (App Router), Tailwind benzeri UI, Radix UI bileşenleri; nginx/1.24.0 (Ubuntu) | Canlı; sayfa sayısı az: `/`, `/login`, `/dashboard`, `/login-deputy`, `/deputy-dashboard` |
| API / CMS | **Directus 11.4.0** (`feri.li-nooks.com`) — admin paneli Directus Studio | Canlı; izinler yanlış yapılandırılmış |
| Dosya depolama | 3 farklı AWS S3 bucket'ı: `ferikids`, `irfancatalogs`, `linooks-prod-books-2026` (eu-north-1) | Dağınık; kitap sayfaları JPG, tek tip adlandırma yok |
| Mobil iOS | App Store: "Fêri: Stories & Reading" v1.4.1 (Ekim 2026), 67.1 MB, iOS 15.1+ | Yayında; 1 puan (5.0) |
| Mobil Android | Google Play: `com.ferikids.app` | Yayında |
| Kardeş ürün | ferikids.app (Kürtçe pazar, IQD fiyatlı, "300+ kitap" iddialı) | Aynı Directus altyapısını paylaşıyor; school.ferikids.app şu an 404 (Vercel) |

**Önemli gözlem:** Directus'ta farklı projelere ait hesaplar var (`editor@irfan.com`, `admin@smart.com`, `nazek@ferikids.app`). Tek Directus kurulumu birden fazla ürünü taşıyor — bu, izin/veri izolasyonu açısından yönetişim riski oluşturuyor.

### 4.2 Veri Modeli (koleksiyonlar ve kayıt sayıları)

Directus'ta 37 uygulama koleksiyonu var. Kayıt sayıları (6 Aralık 2026):

| Koleksiyon | Kayıt | Koleksiyon | Kayıt |
|---|---|---|---|
| tl_books (kitaplar) | **7** | classroom (sınıflar) | 2 |
| tl_book_pages (sayfa sesleri) | 10 | teachers | 2 |
| quizzes | 4 | deputies (kurum) | 1 |
| quiz_complete | 0 | parent_users (veliler) | 18 |
| kids_profile (çocuk profilleri) | 22 | kids_category (konular) | 6 |
| tl_report (okuma kayıtları) | 644 | avatars_pic (avatarlar) | 16 |
| audio_record (veli ses kayıtları) | 6 | badges (rozetler) | 6 |
| Assignments (ödevler) | 4 | series_books (seriler) | 2 |
| assignment_status | 3 | class_groups | 2 |
| subscription (planlar) | 2 | subscription_codes | 1 |
| school_subscription | 1 | user_subscriptions | 2 |
| freetrial_joined | 14 | freetrial_setting | 1 |
| open_purchase | 1 | check_update | 1 |
| tl_notifications (mesajlar) | 6 | home_section_content | 2 |
| class_join_request | 0 | kids_app | (gizli) |

**Yorumlar:**
- **7 kitap**, "500+ kitap" pazarlama iddiasının çok altında; içerik üretim hattı kurulmamış.
- Koleksiyonlar PDF gereksinimlerini büyük ölçüde yansıtıyor (rozet, avatar, ses kaydı, abonelik, serbest deneme, bildirim) — yani **model iskeleti iyi, doldurma ve arayüzler eksik**.
- `tl_report` (644 kayıt) okuma akışının canlı olduğunu gösteriyor: sistem gerçekten kullanılmış.
- **Eksik koleksiyonlar:** coin/puan bakiyesi, seviyeler (levels), diller (languages), duvar kağıtları (wallpapers), karakter envanteri (karakter satın almaları), öğretmen/kurum mesajları (tl_notifications tek tablo), quiz cevapları (öğrenci bazlı kayıt — `quiz_complete` boş).
- Alan tipleri zayıf: `kids_profile.subscribed` string `"false"`; fiyatlar string (`"850 сом"`); `tl_books.language` serbest metin → `"Russia"` gibi hatalı değer; yaş/uzunluk string.

### 4.3 Canlı Web Özellikleri

**Öğretmen paneli (/dashboard):** Girişte `POST /api/teacher-login` (sunucuda, düz metin şifre karşılaştırma) → başarıda localStorage'a **sabit `"authenticated"`** yazılıyor. Panel: Roster (sınıf listesi), Quizzes, Assignments (oluşturma/görüntüleme), Recent Student Activity, Login Instructions, Vocabulary. **Raporlama, sıralama, öğrenci yönetimi, mesajlaşma yok.**

**Kurum paneli (/deputy-dashboard):** Giriş **tamamen tarayıcıda**: JS, `deputies` koleksiyonunu çekip `username/password`'ü istemcide karşılaştırıyor. Panel: School Overview, School Statistics, Manage Classes, Manage Teachers, Assignments, School Reports, Profile Settings. **Sınıf dili atama, öğretmen atama detayı, mesajlaşma, sınıf sıralaması yok.**

**Öğrenci web erişimi: YOK.** PDF "öğrenci girişi web browser üzerinden de olacak" diyor; sitede öğrenci/veli sayfası bulunmuyor (tüm yollar 404).

**Admin paneli:** Directus Studio — kitap ekleme (genel bilgiler + kapak + `bookContent` URL'i + sayfa sesleri), kurum ekleme, abonelik/plan yönetimi gibi işleri ham CMS üzerinden yapılıyor. PDF'deki "Kitap Ekleme Sihirbazı" (genel bilgi → sayfalar → ses → quiz tek akışta), araçlar (yazar/yayınevi/duvar kağıdı/karakter envanteri/coin tanımı), **Wallet (gelir yönetimi)** ve **siteden satın alma** arayüzleri yok.

### 4.4 Mobil Uygulamalar

- iOS v1.4.1 (22 Ekim 2026): "Fixed some UI issues / General improvements". Açıklama Kürtçe (Sorani); kurumların sınıf oluşturabileceği, öğretmen ödev/quiz/rapor özellikleri ve veli takibi anlatılıyor. Kategori: Books; 4+; **"Data Not Collected"** beyanı var.
- Android: `com.ferikids.app` — aynı ürün.
- Backend ile konuşma: uygulamalar Directus REST'e bağlanıyor; public CRUD izinleri nedeniyle uygulama içi "giriş" büyük ölçüde görünüşte.
- `check_update` koleksiyonu (min sürüm iOS/Android = 1.0) var ama pratikte zorlama uygulanmıyor.

### 4.5 İçerik Durumu

7 kitap: 3 İngilizce, 2 Rusça, 1 Kırgızca, 1 Kürtçe. Açıklamaların çoğu "Test description" düzeyinde. Sayfa görselleri JPG olarak S3'te; **yalnızca 1 kitabın (A Special Flower) 10 sayfasında ses kaydı var.** `ageRating` (4+, 8+) ile seviye temsil ediliyor; gerçek "seviye" (aa–Z benzeri) kavramı yok. İçerik üretimi için hiçbir iş akışı, telif belgesi alanı veya çok dilli içerik eşleme (aynı kitabın EN/RU/KY sürümleri) modeli yok.

---

## 5. PDF Gereksinimleri ↔ Mevcut Durum Karşılama Matrisi

| PDF Gereksinimi | Durum | Açıklama |
|---|---|---|
| **Öğrenci: iOS/Android/Web girişi** | ⚠️ Kısmi | iOS/Android var; web yok |
| Öğrenci: Son okunan kitap | ✅ Var | Mobilde; web yok |
| Öğrenci: Okunan/dinlenen kitap + sınav sayıları (listeli) | ⚠️ Kısmi | `tl_report` var ama arayüz özetleri sınırlı |
| Öğrenci: Reading Room (seviye/konu/popüler/video) | ⚠️ Kısmi | `home_section_content` + `kids_category` var; seviye/video yok |
| Öğrenci: Account (şifre, kullanıcı adı, karakter, arka plan, iletişim) | ⚠️ Kısmi | Avatar (16) var; duvar kağıdı koleksiyonu yok; şifre düz metin |
| Öğrenci: Mesajlar (sistem + admin/öğretmen) | ❌ Eksik | `tl_notifications` 6 kayıt; öğrenci mesaj arayüzü yok |
| Öğrenci: Coin kazanma ve harcama (karakter/arka plan) | ❌ Eksik | Coin modeli hiç yok; rozetler (6) var ama coin yok |
| **Öğretmen: Anasayfa istatistikler** | ⚠️ Çok kısmi | Sadece son aktiviteler; günlük aktivite/sınıf performansı/sıralama yok |
| Öğretmen: Account + Mesajlar (toplu/bireysel) | ❌ Eksik | Mesajlaşma arayüzü yok |
| Öğretmen: Sınıf/öğrenci ayarları (toplu ekleme, şifre kartı, seviye) | ❌ Eksik | Roster görünümü var; yönetim işlemleri yok |
| Öğretmen: Raporlama (tarih aralığı, kriter bazlı) | ❌ Eksik | Ham `tl_report` verisi var, rapor ekranı yok |
| **Kurum: Anasayfa istatistikler + sınıf sıralaması** | ⚠️ Kısmi | School Statistics var; sıralama yok |
| Kurum: Sınıf/personel ekleme, dil atama, öğretmen atama | ⚠️ Kısmi | Manage Classes/Teachers var; dil ataması yok |
| Kurum: Mesajlar + raporlama | ❌ Eksik | Yok |
| **Admin: Kütüphane yönetimi (kitap ekleme: bilgi+sayfa+ses+quiz)** | ⚠️ Kısmi | Directus ile ham olarak yapılıyor; sihirbaz, filtre/arama, düzenleme akışı yok |
| Admin: Quiz (max 20 soru, şıklı/doğru-yanlış) | ⚠️ Kısmi | JSON soru modeli var; 20 soru sınırı/doğru-yanlış tipi zorlanmıyor |
| Admin: Kurumlar (ekleme + detay + üyelik süresi) | ⚠️ Kısmi | `deputies` 1 kayıt; süre/dil/kategori alanları ve ekran yok |
| Admin: Araçlar (yazar, yayınevi, kategori, seviye, dil, sınıf, duvar kağıdı, karakter, envanter, puanlama, coin) | ❌ Çoğu eksik | Sadece kategori/avatar var |
| Admin: Wallet (gelir yönetimi) | ❌ Eksik | Yok |
| Admin: Mesajlar + Raporlama | ❌ Eksik | Yok |
| Admin: Siteden satın alma (bireysel/sınıf/kurumsal) | ⚠️ Çok kısmi | `subscription`, `subscription_codes`, `open_purchase` modeli var; ödeme entegrasyonu ve satın alma sayfası yok |

---

## 6. Kritik Bulgular

### 6.1 Güvenlik — ACİL (canlı ortamda aktif riskler)

Bunlar doğrulanmış, anonim (girişsiz) isteklerle gösterilebilen açıklardır:

1. **Düz metin şifreler + herkese açık okuma:** `GET /items/teachers`, `/items/deputies`, `/items/parent_users` hiçbir kimlik doğrulama olmadan şifreleri döndürüyor (`"password":"123456"`, `"password":"12345"`).
2. **İstemci tarafı giriş:** Kurum girişi şifre karşılaştırmasını tarayıcıda yapıyor; öğretmen panelindeki "token" sabit `"authenticated"` metni. Gerçek oturum/kimlik yok.
3. **Public rolde tam CRUD:** Directus "public" politikası 20'den fazla uygulama koleksiyonunda create/read/update/delete iznine sahip: `kids_profile`, `teachers`, `deputies`, `classroom`, `Assignments`, `quizzes`, `audio_record`, `badges`, `avatars_pic`, `tl_report`, `tl_notifications`, `class_groups`, `class_join_request`, `freetrial_*`, `subscription` (update!), `subscription_codes` (update!), `user_subscriptions`, `school_subscription` (update!), `open_purchase`… Yani **herhangi biri** öğretmen/sınıf ekleyip silebilir, ödev ve quiz değiştirebilir, hatta abonelik kayıtlarını güncelleyebilir.
4. **Çocuk verileri açıkta:** `kids_profile` (ad, yaş, fotoğraf URL'i, veli ID, sınıf kodu) ve `tl_report` (kim, hangi kitabı, ne zaman açtı/kapattı) girişsiz okunuyor.
5. **Quiz cevapları açıkta:** `quizzes.questions` JSON'unda `is_correct` alanları public.
6. **Veli ses kayıtları açıkta:** `audio_record` + Directus dosyaları public okunabilir; velilerin kendi sesinden kitap kayıtları herkesin erişiminde.
7. **Directus kullanıcı listesi public:** e-posta adresleri dahil `directus_users` alanları public izinli.
8. **Sürüm yönetimi yok:** `check_update` min sürüm 1.0; zorlamalı güncelleme yok.

### 6.2 Çocuk Verisi, Gizlilik ve Uyum

- App Store listesi **"Data Not Collected"** diyor; backend çocuk profilleri, okuma logları, ses kayıtları tutuyor. Bu beyan ile gerçeklik çelişiyor; mağaza denetiminde hesap sorma / uygulama kaldırma riski var.
- Çocuk verisi için geçerli çerçeveler: ABD'de COPPA, AB'de GDPR (çocuk maddeleri), Rusya pazarı için 152-FZ, Kırgızistan için kişisel veri mevzuatı (2021 tarihli Kırgız KVK Kanunu). Veli onayı akışı, veri silme/ihraç, yaş doğrulama ve gizlilik politikası sayfaları yok (li-nooks.com'da `/privacy` ve `/terms` 404; ferikids.app'de şablon şartlar var, "Irak" yazıyor).
- S3 bucket'larının public okuma durumu ve Directus log/audit politikaları gözden geçirilmeli.

### 6.3 İçerik Açığı

- 7 kitap vs "500+ kitap" iddiası; açıklama/çeviri kalitesi test düzeyinde; sayfa seslendirmesi 1 kitapta.
- Seviyelendirme (leveling) yok — oysa rakiplerin temel gücü bu (Raz-Kids 29 seviye; Epic AR/DRA/F&P filtreleri).
- Çok dilli eşleme yok: aynı kitabın EN/RU/KY sürümleri ayrı kayıtlar, ilişki yok.

### 6.4 Ürün/Özellik Eksikleri

- Öğrenci web erişimi, coin ekonomisi, mesajlaşma (üç rol arasında), raporlama ekranları, kurum sınıf-dil ataması, admin araçları, wallet ve siteden satın alma eksik.
- Öğretmen/kurum panelleri çok ince; PDF'deki istatistikler (günlük aktivite, performans, sıralama) yok.
- Veli "parental control" (süre sınırı vb.) pazarlanıyor; backend'de karşılığı görünmüyor.

### 6.5 Teknik Borç

- 3 ayrı S3 bucket'ı, tutarsız dosya adları; kitap sayfaları "ilk URL + artan isim" varsayımıyla üretiliyor.
- Tek Directus birden çok ürün taşıyor; yedekleme/restore ve ortam (stage/prod) ayrımı belirsiz.
- `tl_books.bookContent` tek URL; sayfa görselleri için koleksiyon yok (yalnızca ses için `tl_book_pages`).
- Tip disiplini yok (string boolean, string fiyat, serbest metin dil).

---

## 7. Pazar ve Rakip Analizi

### 7.1 Pazar Büyüklüğü ve Trendler

- Küresel çocuk dijital okuma pazarı **2025'te 4,8 milyar USD'yi aştı**; mobil uygulamalar payın %62'sinden fazlasını oluşturuyor ([UTW 2026 raporu](https://www.utw.net.cn/2191/view-474350-1.html)).
- Oyunlaştırılmış okuryazarlık uygulamaları segmenti **2025: 4,8 milyar USD → 2034: 23,1 milyar USD** (CAGR ~%19) ([Market Intelo](https://marketintelo.com/report/gamified-kids-literacy-apps-with-science-of-reading-market)).
- Okuma ödül uygulamaları (Beanstack, BoomReader) trendleri: puan, rozet, sanal para birimi, meydan okuma (challenge) mekanikleri okul/kütüphane programlarının standardı haline geliyor ([LP Information](https://www.lpinformationdata.com/reports/2026033/reading-rewards-app#1)).
- 2025-2026'da yükselen trend: **AI destekli okuma** — kişiselleştirilmiş öneriler (Epic), çocuğu sesli dinleyip düzelten AI koçlar (Ello, Microsoft Reading Coach).

### 7.2 Rakip Karşılaştırması

| Özellik | li-nooks (bugün) | Epic! | Raz-Kids/Kids A-Z | Reading Eggs | Readmio | Vooks | Ello |
|---|---|---|---|---|---|---|---|
| Kitap sayısı | 7 | 40.000+ | 800+ (seviyeli) | ~3.000+ ders/kitap | Yüzlerce | Yüzlerce (animasyonlu) | AI tabanlı |
| Diller | EN/RU/KY/KU (iddia) | EN/ES/FR/CN | EN/ES | EN | 8+ dil | EN | EN |
| Seviyelendirme | ❌ (yaş etiketi) | ✅ AR/DRA/F&P | ✅ 29 seviye (aa–Z) | ✅ (ders yolu) | ❌ | ❌ | ✅ (okuma seviyesi) |
| Okul/sınıf paneli | ⚠️ ince | ✅ (ABD/Kanada ücretsiz) | ✅ güçlü | ✅ | ❌ | ⚠️ öğretmen planı | ⚠️ |
| Ödev atama + takip | ⚠️ kısmi | ✅ | ✅ | ✅ | ❌ | ⚠️ | ❌ |
| Quiz/okuduğunu anlama | ⚠️ 4 quiz | ✅ | ✅ | ✅ | ❌ | ⚠️ çalışma kağıdı | ✅ |
| Veli ses kaydı | ✅ (koleksiyon var) | ❌ | ❌ | ❌ | ✅ (imza özellik) | ❌ | ❌ |
| Rozet/ödül | ⚠️ 6 rozet | ✅ | ✅ (yıldız) | ✅ (altın yumurta) | ❌ | ❌ | ✅ |
| Sesli okuma | ⚠️ 1 kitap | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ (AI dinler) |
| Offline | ✅ (iddia) | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| Fiyat | 100 som/ay, 850 som/yıl | ~$9,99/ay; $71,99/yıl | Sınıf lisansı ~$333/yıl (36 öğrenci) | ~$9,99–13,99/ay (4 çocuk) | $5,99–12,99/ay; $39,99–49,99/yıl | ~$5–7/ay | Free + plan |

### 7.3 Fiyatlandırma Karşılaştırması

- **Epic!:** Okullara ücretsiz (ABD/Kanada); aile $9,99/ay veya $71,99/yıl ([Epic](https://www.getepic.com/educators), [Norwich Wire](https://norwichwire.co.uk/tech/epic-books-complete-guide/)).
- **Raz-Plus:** 36 öğrenci + 1 öğretmen sınıf lisansı ~$333/yıl; bölge lisanslarında birim maliyetler düşüyor ([Hawker Brownlow](https://hawkerbrownlow.com/collections/all?page=28), FOIA sipariş örnekleri).
- **Reading Eggs:** Aile ~$9,99–13,99/ay, 4 çocuğa kadar ([App Store](https://apps.apple.com/hk/app/reading-eggs-learn-to-read/id726696040)).
- **Readmio:** $5,99–12,99/ay; yıllık $39,99–49,99; ömür boyu $159 ([App Store](https://apps.apple.com/us/app/readmio-read-aloud-books/id1473021827)).
- **li-nooks bugün:** ~100 som/ay (~$1,15) ve 850 som/yıl (~$9,8) — bölgeye uygun, rekabetçi bir başlangıç fiyatı; ancak kurumsal (sınıf/okul) lisanslama modellenmemiş.

### 7.4 Kırgızistan Fırsatı

- Kırgızistan hükümeti Kırgızca çizgi film, dizi, sesli kitap ve mobil uygulamalar için ek **222 milyon som** ayırmayı planlıyor ([24.kg](https://24.kg/article/multiki-shou-i-prilozheniya-na-kyrgyzskij-yazyk-vydelyat-eshe-222-milliona), [Gazeta.kg](https://gazeta.kg/policy/228957-multiki-shou-i-prilozhenija-na-kyrgyzskij-jazyk-vydeljat-eshe-222-milliona.html)).
- Okul öncesi için ~60 bin Kırgızca çocuk kitabı basılacak; dijital platform 2.344 kuruma genişletilecek ([MIR24](https://kg.mir24.tv/news/16690176/novye-cifrovye-proekty-dlya-izucheniya-kyrgyzskogo-yazyka-zapustyat-v-kyrgyzstane)).
- Okulların %99'unun internete bağlı olduğu belirtiliyor ([UNDP raporu](https://www.undp.org/sites/g/files/zskgke326/files/migration/kg/18b348974c599c1621dc95bf64addc65a5c4abacb01c50cdaf9751a8876ccdbc.pdf)) — okul tabanlı dijital okuma altyapısı hazır.
- **Sonuç:** li-nooks'un EN/RU/KY çok dilliliği ve okul/kurum katmanı, bu devlet programlarıyla uyumlu. Devlet/bakanlık iş birliği (içerik lisansı, okul lisansları, hibe) hem içerik açığını hem geliri çözecek en güçlü kaldıraç.

### 7.5 Konumlandırma Önerisi

> **"Kırgızistan ve Orta Asya için okul-veli-çocuk ekosistemi olan, çok dilli (KY/RU/EN) dijital kütüphane."**

Farklılaştırıcılar (gerçekten var olan veya yapılabilir olanlar):
1. **KY/RU/EN üç dil + okul katmanı** — Epic/Raz-Kids bu pazarda yok.
2. **Veli ses kaydı** — Readmio ile aynı imza özelliği; Orta Asya'da rakip yok.
3. **Kurum (okul) paneli + sınıflar arası yarışma** — Fêri'de pazarlanan, li-nooks'ta geliştirilecek.
4. **Coin/rozet ekonomisi** — bölgede standardı belirleyecek oyunlaştırma.
5. **Devlet programı uyumu** — Kırgızca içerik zorunluluğunu karşılayan ilk ticari platform olma fırsatı.

---

## 8. Teknoloji Stratejisi

### 8.1 Mobil: Flutter mı, React Native mı?

PDF "Flutter ile hazırlanacak" diyor ancak bunun şart olmadığını belirttiniz. Karar matrisi:

| Kriter | Flutter (mevcut muhtemel) | React Native (Expo) | Ağırlık |
|---|---|---|---|
| Mevcut uygulamayı yeniden kullanma | ✅ Muhtemelen sıfırdan yazım gerekmez | ❌ Yeniden yazım gerekir | Yüksek |
| iOS+Android performansı (animasyonlu kitap okuyucu) | ✅ Çok iyi | ⚠️ İyi (yeni mimaride) | Orta |
| Web çıktısı (öğrenci web) | ⚠️ Flutter Web ilk yükleme ağır, SEO yok | ⚠️ react-native-web sınırlı | Düşük (öğrenci web'i Next.js ile ayrı yapılacak) |
| Takımın mevcut bilgisi | ✅ (mevcut uygulama buna işaret ediyor) | ❓ | Yüksek |
| E-pub/PDF render, ses, offline | ✅ güçlü paketler | ✅ | Eşit |

**Öneri:** Mevcut mobil uygulama Flutter ise (ekiPten doğrulayın) **Flutter'da kalın.** Öğrenci web deneyimini Flutter Web ile değil, mevcut **Next.js** uygulamasına ayrı bir öğrenci bölümü ekleyerek çözün (SEO, okul bilgisayarlarından erişim, hız). Öğretmen/kurum panelleri zaten Next.js'te. Böylece:
- Mobil: Flutter (iOS/Android) — yeniden kullanım, hızlı iterasyon.
- Web: Next.js — pazarlama + öğrenci + öğretmen + kurum.
- Tek "mobil için yeniden yazım" maliyeti yok.

Uygulama gerçekte Flutter değilse bile, mevcut kod tabanının dili neyse onu korumak aynı mantıkla önerilir; yeniden yazım ancak kod kalitesi taşınamaz düzeydeyse gündeme gelmelidir.

### 8.2 Backend/API Stratejisi: Directus'u doğru kullanmak

Directus 11 güçlü ve ücretsizdir; sorun Directus'un kendisi değil, yapılandırmasıdır. Önerilen hedef model:

1. **Kullanıcıları Directus'a taşıyın:** Öğretmen, kurum ve veli hesapları `directus_users`'a taşınıp `Teacher`, `Deputy`, `Parent` rollerine bağlanmalı → şifreler otomatik olarak **hash'lenir** (argon2/bcrypt), oturum `JWT` ile yapılır, rol bazlı politika uygulanır. (`teachers`/`deputies`/`parent_users` koleksiyonları profil detayı olarak kalır, `user` alanı ile bağlanır.)
2. **Public CRUD kapatılır:** Her koleksiyon için rol bazlı izinler tanımlanır (öğrenci kendi `kids_profile`+`tl_report` kaydını görebilir — `$CURRENT_USER` filtreleri ile).
3. **İnce API katmanı (opsiyonel ama önerilir):** Next.js API routes üzerinden `/api/*` uçları (login, me, books, progress, quiz-submit…) Directus'a proxy yapar; iş kuralları (coin kazanımı, rozet kontrolü, quiz değerlendirme, abonelik doğrulama) **istemcide değil bu katmanda** çalışır. Aynı katman ödeme webhook'larını ve öğretmen/kurum raporlamasını barındırır.
4. **Ayrı ürünleri ayırın:** Fêri (Kürtçe) ve li-nooks ya ayrı Directus projelerine ya da net koleksiyon önekleri + izin duvarlarına ayrılmalı; üçüncü taraf proje hesapları (`admin@smart.com` vb.) bu kurulumdan çıkarılmalı.
5. **Ortamlar:** `staging`/`prod` ayrımı, düzenli yedekleme, Directus sürüm takibi (11.4 → güncel 11.x).

### 8.3 Hedef Mimari

```mermaid
flowchart LR
    subgraph Clients
        M[Flutter iOS/Android<br/>öğrenci + veli]
        W[Next.js Web<br/>pazarlama/öğrenci/öğretmen/kurum]
        A[Directus Studio<br/>admin paneli]
    end
    subgraph API Layer
        NX[Next.js /api/* BFF<br/>iş kuralları, coin, rapor, ödeme]
        DR[Directus REST + Auth<br/>JWT, roller, politikalar]
    end
    subgraph Storage
        DB[(PostgreSQL<br/>Directus)]
        S3[AWS S3<br/>tek bucket: linooks-prod-books]
        FS[Directus Files<br/>kapak, ses, avatar]
    end
    M --> NX
    W --> NX
    M -.sadece içerik okuma.- DR
    W -.sadece içerik okuma.- DR
    NX --> DR
    A --> DR
    DR --> DB
    DR --> FS
    NX --> S3
    M --> S3
    W --> S3
```

### 8.4 Kimlik Doğrulama Tasarımı (hedef)

| Rol | Giriş | Kimlik | Yetki kapsamı |
|---|---|---|---|
| Öğrenci | PIN / veli onayı + profil seçimi | Veli JWT + `kids_profile_id` | Kendi profili, atanmış kitapları, kendi logları |
| Veli | e-posta/kullanıcı adı + şifre | Directus JWT (Parent rolü) | Kendi çocukları, ses kayıtları, abonelik |
| Öğretmen | kullanıcı adı + şifre | Directus JWT (Teacher) | Kendi sınıfları + öğrencileri |
| Kurum | kullanıcı adı + şifre | Directus JWT (Deputy) | Kendi okulu + sınıfları + öğretmenleri |
| Admin | e-posta + şifre (+2FA önerilir) | Directus JWT (Administrator) | Tümü |

Şifre politikası: minimum 8 karakter, karmaşıklık; parola sıfırlama akışı (e-posta); çocuk PIN'i 4 haneli (veli yönetiminde).

---

## 9. Veri Modeli İyileştirme Önerileri

1. **`tl_books`:** `language` → diller tablosuna FK; `length` → int sayfa sayısı; `readTime` → int dakika; `ageRating`'e ek **`reading_level`** (ör. 1-10 ya da aa–Z) ekle; çok dilli eşleme için `book_group` (aynı kitabın dil sürümleri).
2. **Kitap sayfaları:** `tl_book_pages`'a `image` (dosya) ekle; `bookContent` tekil URL kaldır; EPUB/PDF desteği için `file` alanı.
3. **Coin ekonomisi:** Yeni koleksiyonlar: `coins` (bakiye + hareket geçmişi `coin_transactions`), `coin_settings` (okuma/dinleme/quiz başına kazanım, admin tanımlı — PDF "Puanlama Tanımı, Coin Bölümü"), `avatars` + `wallpapers` + fiyat alanları, `purchases` (öğrenci harcamaları).
4. **Quiz:** `quiz_attempts` (öğrenci, soru bazlı cevaplar, skor, süre) — `quiz_complete`'in yerine; doğru cevap alanları yalnızca yetkili rollere.
5. **Mesajlaşma:** `messages` (gönderen, alıcı tipi: öğrenci/sınıf/okul/tümü, okundu durumu) veya `tl_notifications`'ın hedef/okunma alanlarıyla genişletilmesi.
6. **Kurumlar:** `schools` koleksiyonu (ad, ülke, dil(ler), kategori, aktiflik, üyelik başlangıç/bitiş, sınıf sayısı) — şu an `deputies` tek kayıtta kurum bilgisi taşıyor.
7. **Abonelik:** fiyatları decimal + para birimi alanı; `user_subscriptions`/`school_subscriptions`'a başlangıç/bitiş/otomatik yenileme/ödeme sağlayıcı alanları.
8. **Genel:** string-boolean/string-sayı alanlarını doğru tiplere taşı; tüm koleksiyonlara `status` + soft-delete; `check_update`'i gerçek sürüm zorlama mantığına bağla.

---

## 10. Ürün Yol Haritası

### Faz 0 — Acil Güvenlik ve Temizlik (1-2 hafta) ⛔ ÖNCELİK

*Sorumlu: kıdemli backend/DevOps. Canlı ortamda hemen yapılmalı.*

- Public CRUD izinlerini kapat; koleksiyon bazında rol izinlerini tanımla.
- Şifreleri hash'le (kullanıcıları `directus_users`'a taşı veya en azından hash + geçici geçiş).
- İstemci tarafı girişleri kaldır; gerçek JWT oturumu kur (web + mobil).
- Quiz cevapları, çocuk profilleri, loglar, ses kayıtları için okuma kısıtları.
- S3 bucket erişim politikalarını gözden geçir (public list/read kapat).
- `directus_users` public okumasını kapat; üçüncü taraf proje hesaplarını ayır.
- App Store "Data Not Collected" beyanını düzelt; gizlilik politikası ve şartlar sayfalarını yayınla (li-nooks.com/privacy, /terms).
- Etkilenen tüm şifreleri sıfırlat ve kullanıcılara bilgi ver.

### Faz 1 — Öğrenci Deneyimi ve İçerik Tabanı (6-8 hafta)

- Kitap içerik hattı: 50+ kitapla başla (KY/RU/EN karışımı); sayfa görselleri + seslendirme iş akışı; tek S3 bucket'a göç; EPUB/PDF altyapısı.
- Öğrenci web bölümü (Next.js): giriş → anasayfa (son kitap, okunan/dinlenen/quiz sayıları), Reading Room (seviye/konu/popüler), kitap okuyucu (sayfa çevirme, sesli okuma, veli sesi), quiz akışı.
- Mobilde aynı akışın iyileştirilmesi + offline modun doğrulanması.
- Veli: çocuk profilleri, okuma takibi, süre sınırı (parental control), ses kaydı.

### Faz 2 — Öğretmen ve Kurum Panelleri (6-8 hafta)

- Öğretmen: sınıf/öğrenci yönetimi (toplu ekleme, şifre kartı çıktısı, seviye atama), ödev atama, quiz oluşturma (max 20 soru, şıklı/doğru-yanlış), anasayfa istatistikleri (günlük aktivite, performans, sıralama), raporlama (tarih aralığı + kriter filtresi), mesajlaşma (toplu/bireysel).
- Kurum: okul istatistikleri, sınıf/öğretmen atama, sınıflara dil/kategori atama, okul raporları, mesajlaşma, sınıflar arası yarışma modülü.

### Faz 3 — Oyunlaştırma ve Ekonomi (4-6 hafta)

- Coin sistemi: okuma/dinleme/quiz başına coin (admin tanımlı kurallar), harcama mağazası (avatar, duvar kağıdı, karakter envanteri).
- Rozet sistemi genişletme (seri, seviye, etkinlik rozetleri) + liderlik tablosu (sınıf/okul).
- PDF'teki "karakter şekillendirme" ve "background değiştirme" tam akışı.

### Faz 4 — Ödeme ve Abonelik (4-6 hafta)

- Web'de satın alma sayfası: bireysel / sınıf / kurumsal planlar (Stripe veya bölgesel sağlayıcı).
- Mobilde App Store IAP + Google Play Billing (komisyon kısıtlarına uygun akış).
- Abonelik yönetimi (otomatik yenileme, iptal, dondurma), kod tabanlı aktivasyon (`subscription_codes`), serbest deneme (`freetrial_*`) akışının tamamlanması.
- Admin Wallet ekranı: gelir, aktif abonelikler, kurum faturaları.

### Faz 5 — İçerik Ölçekleme ve AI (sürekli)

- 300+ kitaba ölçekleme; profesyonel seslendirme; okul müfredatıyla hizalama.
- Kırgızistan devlet programlarıyla iş birliği (içerik lisansı, okul lisansları, hibe başvurusu).
- AI: kişiselleştirilmiş öneriler, kelime sözlüğü (Vocabulary modülünün devamı), orta vadede "çocuğu dinleyen AI okuma koçu" (Ello/Microsoft Reading Coach modeli).

**Toplam:** 2 geliştirici (1 mobil, 1 web/backend) + 1 tasarımcı + içerik ekibiyle **~6-9 ay** içinde PDF gereksinimlerinin tamamı karşılanabilir.

---

## 11. Özellik Önceliklendirmesi (MoSCoW)

**Must have (ilk sürüm):**
- Güvenlik düzeltmeleri (Faz 0) — tamamı
- Öğrenci web + mobil okuma akışı (okuyucu, sesli okuma, quiz)
- Gerçek kimlik doğrulama (4 rol)
- Öğretmen: sınıf yönetimi + ödev + temel rapor
- Kurum: sınıf/öğretmen yönetimi + okul istatistiği
- 50+ kitaplık içerik (KY/RU/EN)
- Abonelik + ödeme (temel)

**Should have:**
- Coin/rozet ekonomisi ve harcama mağazası
- Mesajlaşma (tüm roller)
- Veli ses kaydı ve parental control
- Sınıflar arası yarışma
- Gelişmiş raporlama (tarih aralığı, kriter)

**Could have:**
- Video bölümü, seriler, karakter envanteri derinliği
- AI öneriler, AI okuma koçu
- EPUB/PDF tam desteği

**Won't have (şimdilik):**
- VR/AR kitaplar (Bookful modeli), canlı ders/sohbet

---

## 12. Başarı Metrikleri (KPI)

| Alan | Metrik | Hedef (12 ay) |
|---|---|---|
| Büyüme | Aktif okul (kurum), aktif sınıf, MAU | 50 okul / 500 sınıf / 20.000 MAU |
| Etkileşim | Günlük ortalama okuma süresi, aylık kitap/çocuk | 15 dk/gün, 8 kitap/ay |
| Öğrenme | Quiz tamamlama, quiz başarısı | ≥%60 tamamlama |
| Tutma | D7/D30 tutma (çocuk), okul yenileme oranı | D7 ≥%25, yenileme ≥%80 |
| Teknik | Crash-free, sayfa yükleme <3s, offline çalışma | %99,5 crash-free |
| Gelir | Ödeyen abone, kurumsal sözleşme | 5.000 bireysel + 20 kurum |

---

## 13. Ekip ve Maliyet Tahmini (kaba)

| Kalem | Tahmin |
|---|---|
| Faz 0 güvenlik (dış destek dahil) | 1 kıdemli backend 1-2 hafta (~$2-4K) |
| Faz 1-4 geliştirme | 2 dev + 1 tasarımcı, ~6-8 ay (~$50-80K bölgesel ücretlerle; dış kaynak kullanımına göre değişir) |
| İçerik (50→300 kitap; lisans, çeviri, seslendirme) | Kitap başına $50-300 (lisans+prodüksiyon); 300 kitap ~$15-60K + devlet iş birliğiyle düşebilir |
| Altyapı (Directus sunucusu, S3, CDN) | ~$100-300/ay bu ölçekte; CDN + yedekleme eklenince artar |

> Not: Rakamlar kaba yönlendirmedir; ekip ücretlerinize ve içerik tedarik modeline göre güncellenmelidir.

---

## 14. Riskler ve Önlemler

| Risk | Olasılık/Etki | Önlem |
|---|---|---|
| Çocuk verisi sızıntısı (mevcut açık) | Yüksek/Yüksek | Faz 0'ı hemen uygula; olay müdahale planı; şifre sıfırlama |
| Mağaza politikası ihlali (Data Not Collected beyanı) | Orta/Yüksek | Beyanı düzelt, gizlilik politikası yayınla, veri haritası çıkar |
| İçerik üretim darboğazı (7→300 kitap) | Yüksek/Orta | Devlet iş birliği, yayınevi lisansları, içerik operasyon sorumlusu |
| Telif sorunları (kitap görselleri/sesler) | Orta/Yüksek | Lisans sözleşmeleri, Creative Commons / kamu malı + özgün üretim dengesi |
| Tek Directus'ta çoklu ürün | Orta/Orta | Ürün izolasyonu veya ayrı kurulum; yedekleme/restore tatbikatı |
| Kırgızca içerik kalitesi (dil/editör) | Orta/Orta | Yerel editör/öğretmen ağı; müfredat danışmanı |
| Ödeme sağlayıcı erişimi (bölgesel kısıtlar) | Orta/Orta | Stripe + yerel alternatifler; IAP zorunluluğuna uyum |
| Ekip küçüklüğü → özellik yığılması | Yüksek/Orta | Faz disiplini, MoSCoW, tek "ürün sahibi" |

---

## 15. Ekler

### A. Kaynakça (incelenen başlıca kaynaklar)

**Proje:**
- li-nooks.com (web, girişler, JavaScript paketleri)
- feri.li-nooks.com (Directus API: koleksiyonlar, izinler, roller, veriler — salt okunur)
- [App Store — Fêri: Stories & Reading](https://apps.apple.com/us/app/f%C3%AAri-stories-reading/id6446984874)
- [Google Play — com.ferikids.app](https://play.google.com/store/apps/details?id=com.ferikids.app)
- [ferikids.app](https://www.ferikids.app/en) (kardeş ürün)

**Rakipler:**
- [Epic!](https://www.getepic.com/in/schoolplus), [Epic educators](https://www.getepic.com/educators)
- [Raz-Kids](https://www.raz-kids.com/), [LibGuides: Literacy Lab](https://uncg-lis.libguides.com/c.php?g=1463926&p=10892607)
- [Reading Eggs (App Store)](https://apps.apple.com/hk/app/reading-eggs-learn-to-read/id726696040)
- [Khan Academy Kids](https://apps.apple.com/tm/app/khan-academy-kids/id1378467217)
- [Readmio](https://apps.apple.com/us/app/readmio-read-aloud-books/id1473021827), [Readmio makale](https://www.readmio.com/articles/jak-si-vytvorit-vlastni-mluvene-pohadky)
- [Vooks](https://info.vooks.com/vooks-faq)
- [Ello AI Tutor](https://apps.apple.com/us/app/ello-reading-math-tutor/id6739630070)
- [Свет — "Почитай мне"](https://xn--80aacacvtbthqmh0dxl.xn--p1ai/news/pochitaj-mne-ozvuchivajte-lyubimoe-proizvedenie-iz-kollekcii-prilozheniya-svet-i-delites-s-blizkimi/)
- [Teacher-Approved Reading Apps (TRR)](https://www.theresourceregistry.com/blog/teacher-approved-reading-apps-k5)

**Pazar:**
- [UTW: Çocuk okuma uygulamaları küresel pazar 2026](https://www.utw.net.cn/2191/view-474350-1.html)
- [Market Intelo: Gamified Kids Literacy Apps](https://marketintelo.com/report/gamified-kids-literacy-apps-with-science-of-reading-market)
- [LP Information: Reading Rewards App Market](https://www.lpinformationdata.com/reports/2026033/reading-rewards-app#1)
- [24.kg — Kırgızca içerik için 222 milyon som](https://24.kg/article/multiki-shou-i-prilozheniya-na-kyrgyzskij-yazyk-vydelyat-eshe-222-milliona)
- [Gazeta.kg](https://gazeta.kg/policy/228957-multiki-shou-i-prilozhenija-na-kyrgyzskij-jazyk-vydeljat-eshe-222-milliona.html)
- [MIR24 — Kırgızca dijital projeler](https://kg.mir24.tv/news/16690176/novye-cifrovye-proekty-dlya-izucheniya-kyrgyzskogo-yazyka-zapustyat-v-kyrgyzstane)
- [UNDP — Kırgızistan okulları internet raporu](https://www.undp.org/sites/g/files/zskgke326/files/migration/kg/18b348974c599c1621dc95bf64addc65a5c4abacb01c50cdaf9751a8876ccdbc.pdf)
- [Epic fiyat kılavuzu (Norwich Wire)](https://norwichwire.co.uk/tech/epic-books-complete-guide/)
- [Raz-Plus sınıf lisansı (Hawker Brownlow)](https://hawkerbrownlow.com/collections/all?page=28)

### B. Hızlı Başlangıç Kontrol Listesi (Faz 0)

- [ ] Public policy'deki tüm uygulama koleksiyonu CRUD izinlerini kaldır
- [ ] `teachers`, `deputies`, `parent_users` şifrelerini hash'le / kullanıcıları Directus'a taşı
- [ ] `/api/teacher-login` ve deputy login'i gerçek JWT akışına çevir; `"authenticated"` sabit tokenı kaldır
- [ ] Quiz JSON'unda `is_correct` alanlarını public'ten gizle
- [ ] `kids_profile`, `tl_report`, `audio_record` okuma izinlerini sahiplik bazlı yap
- [ ] S3 bucket izinlerini denetle
- [ ] App Store/Play beyanları + gizlilik politikası sayfalarını yayınla
- [ ] Tüm etkilenen şifreleri sıfırlat

---

*Bu doküman; canlı sistem, PDF gereksinimleri ve güncel pazar verileri esas alınarak hazırlanmıştır. Faz bazlı uygulamaya geçmeden önce mobil kod tabanının mevcut dili ve ekip kapasitesi doğrulanmalıdır.*
