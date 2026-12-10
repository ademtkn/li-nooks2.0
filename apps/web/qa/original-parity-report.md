# Orijinal platform paritesi — 9–10 Aralık 2026

Bu tur `docs/21` bilgi mimarisini uygular; özgün Li-Nooks lacivert/mavi/sarı paletini kullanır.
Referanslar [öğretmen girişi](https://li-nooks.com/login) ve
[kurum panelidir](https://li-nooks.com/deputy-dashboard). Canlı hesaplar yalnızca okunmuştur;
giriş bilgileri veya gerçek çocuk/kullanıcı kayıtları fixture ve ekran kanıtlarına alınmamıştır.

## P1–P12 teslim haritası

| Madde | Teslim / doğrulama |
| --- | --- |
| P1 | Öğretmen ana sayfasının ilk bölümü Login Instructions: sınıf seçimi, okunur sınıf kodu, çalışan kopyala ve elle kopyalama hata mesajı. Native Chrome kopyalama bildirimi doğrulandı. Sınıf kodu → izinli profil akışı anlatılır; tüm profillere zorunlu PIN dayatılmaz. |
| P2 | Recent Assignments: kitap/sınıf/tarih/ilerleme/durum, durum filtresi ve en yeni ödevin önce sıralanması. Tarihli yeni demo ödevinde Overdue doğrulandı; tamamlanan ödevin gecikmiş sayılmaması testlidir. |
| P3 | Recent Student Activity: öğrenci/kitap/zaman, Today / Earlier this week / Earlier grupları, günlük tekil okuyucu/kitap/dakika özeti. Sabit demo tarihi görünür; saat dilimi Asia/Bishkek. |
| P4 | Tek diyalog: kitap, açık sınıf seçimi, tüm sınıf veya seçili öğrenciler, teslim tarihi ve uygun kitapta quiz. Native Chrome'da 2 A → 3 B geçişi, öğrenci sayısı, kitap değişiminde tarihin korunması ve kayıt doğrulandı. |
| P5 | Kurumda Books Read / Students / Classes / Teachers kartları bu sıradadır; School Statistics ayrı bölüm ve rotadır. Sayılar ortak sentetik roster/etkinlik kaynağından türetilir. |
| P6 | Add Class: ad, benzersiz kod, öğretmen, dil, gerçek roster'dan Current enrollment. Yeni sınıf 0 öğrenciyle oluşur; hayalî sayaç düzenlenmez. Native Chrome'da özel kod, öğretmen ve dil ile sınıf oluşturuldu, boş roster doğrulandı. |
| P7 | Öğretmen listesi ve profilinde Subject, Classes Teaching, Email, Phone görünür. Native profil ayrıntısı doğrulandı; branş verisi okul kapsamına özel demo ek bilgisidir. |
| P8 | Abonelikte aktif/süresi dolmuş/aboneliksiz durumlar, bitiş tarihi ve yükseltme önizlemesi. Native Chrome'da aktif durum, bitiş ve sınıf kodundan plan önizlemesi doğrulandı. Üç tarih durumu ve süre sınırı birim testlidir; ödeme/Premium aktivasyonu yapılmaz. |
| P9 | Okul adı, yerel logo önizlemesi, e-posta ve telefon. Projedeki PNG ile yükleme/önizleme/kaydetme sınandı; değişiklik başlıkta ve kurum özetinde görüldü. Geçersiz MIME/protokol/boyut ve yabancı okul yazmaları testlidir. |
| P10 | Mobil şart: Bireysel / Öğrenci & Kurum kapıları aynı giriş ekranında. Kod DeepSeek'e aittir. |
| P11 | Mobil şart: sınıf kodu → yalnız izinli profiller; sunucunun yetkilendirdiği PIN'siz profil doğrudan açılır, korumalı profil PIN ister. Canlı çocuk fixture'ı kopyalanmaz. |
| P12 | Mobil şart: bireysel giriş/kayıt + Google/Apple/E-posta, hata/offline ve yetişkin kapısı durumları. Mobil kod veya entegrasyon testi bu PR'ın kapsamında değildir. |

Mobil teslim kaynağı [18a şartıdır](../design/18a-MOBIL-TASARIM-SARTI.md).
`docs/` sahipliği nedeniyle lead hedef docs dosyasına taşır. P10–P12 için uygulama/final QA
onayı DeepSeek'tedir; burada mobil kodun tamamlandığı iddia edilmez.

Öğretmen sayfasında P1 → P2 → P3 → P4 → Class and Account Settings → Go to Download
DOM sırası korunur. Masaüstünde ilk üç bölüm yan yanadır; telefonda aynı sırada alt alta akar.
İndirme yönlendirmesi mevcut dahili bölüme gider; eski ürüne ait mağaza URL'si açılmaz.

Kurum sırası: dört kart → Statistics → Manage Classes → Manage Teachers → Assignments →
Reports → Profile Settings → Subscription. Yeni `/statistics` ve `/assignments` alt rotaları,
var olan `/school-report`, `/school-subscription`, sınıf/öğretmen ayrıntıları ve raporlar korunur.

## Admin koruması

Book Studio davranışı ve admin kaynakları bu PR'da değiştirilmez. Yeni branch güncel
`main` (`1b1c12ba`) üzerinden hazırlanır; önceki tasarım branch'inin eski admin kodu taşınmaz.
[Bütünlük kaydı](original-parity-admin-integrity.json) on temel Studio dosyasının main ile
aynı blob kimliğine sahip olduğunu gösterir: metadata, sayfalar, ses, quiz, yayın, form,
taslak, ses yardımcıları, yayın kontrolleri ve kütüphane durumu.

Admin, izole inceleme dizinindeki main kaynaklarından production olarak derlendi.
Native Chrome'da demo login → OTP → katalog → Yeni kitap → beş adımlı Book Studio açıldı.
Mevcut kitap değiştirilmedi ve yayın yapılmadı. Ortak UI renk token'ları dışında admin
iş akışına müdahale yoktur.

## Kalite kapısı

| Kontrol | Sonuç |
| --- | --- |
| Web testleri | **59/59** |
| Ortak UI semantik SSR testleri | **9/9** |
| Admin ses/yayın ön kontrol regresyonları | **10/10** |
| Web / UI / admin typecheck | **Geçti** |
| Web ve izole admin production build | **Geçti** |
| KY/RU/EN, 1013 eski anahtar, placeholder eşitliği | **Geçti** |
| HTTP rota/dil, noindex, SEO ve P1–P4 sırası | **99/99** |
| Geçersiz rota 404 | **5/5** |
| Değişen canonical TS/JSON için Biome | **Temiz** |

HTTP kanıtı [bu dosyadadır](original-parity-http-results.json). Doğrudan HTTP kontrolleri
tarayıcı etkileşim testi gibi sunulmaz. Bu tur yeni axe taraması yapılmadı; klavye/semantik
kontroller, ortak bileşen SSR testleri, görünür odak/reduced-motion kuralları ve light/dark
kontrast testleri korundu. E-posta/parola, gerçek ödeme veya üretim API oturumu kullanılmadı.

## Önce / sonra kanıtı

Ekranlar yalnız sentetik yerel veridir. Önce görüntüleri önceki yerel production sürümünden
native Chrome ile alındı; tarayıcı araç çubuğu kırpıldı. Sonra görüntüleri aynı gerçek
Chrome'un **Capture full size screenshot** eylemiyle alındı; DOM görüntüsü yeniden çizilmedi.
PNG'ler DPR 2 kullanır. Perspektif/thumbnail veren işletim sistemi görüntüleri teslim edilmez.

| Yüzey | Önce | Sonra |
| --- | --- | --- |
| Öğretmen masaüstü | [1249px](screenshots/original-parity/before_teacher.png) | [1249px tam sayfa](screenshots/original-parity/after_teacher_desktop.png) |
| Kurum masaüstü | [1249px](screenshots/original-parity/before_school.png) | [1440px tam sayfa](screenshots/original-parity/after_school_desktop.png) |
| Öğretmen tablet / telefon | — | [768px](screenshots/original-parity/after_teacher_tablet.png) · [390px](screenshots/original-parity/after_teacher_mobile.png) |
| Kurum tablet / telefon | — | [768px](screenshots/original-parity/after_school_tablet.png) · [375px](screenshots/original-parity/after_school_mobile.png) |
| İşlem içi kanıt | — | [Tek ödev diyaloğu](screenshots/original-parity/assignment_dialog.png) · [Sınıf formu](screenshots/original-parity/class_form.png) |

Son kaynak incelemesinde çakışan `?class=` filtresinin sınıf detay kimliğini geçersiz
kılması düzeltildi ve regresyon testi eklendi. Rapor ekranındaki ikinci sınıf seçici
kaldırıldı; raporun kendi kapsam filtresi tek seçim kaynağıdır.

## Demo ve sözleşme sınırları

Model kaynağı `@linooks/contracts`'tır. `ClassRoom`, `School`, `TeacherProfile`, `Assignment`,
`SchoolStats`, `TeacherDashboardStats`, `ReportRequest/Result` vb. mevcut şemalar kullanılır.
Sınıf kodu ve öğretmen branşı, mevcut create request'lerinde bulunmadığından yalnız yerel
önizleme seçenekleri olarak iletilir; ortak request genişletilmez. Okul iletişim alanları
mevcut TeacherProfile alanlarından türetilerek doğrulanır. Lead'in gerçek API/şema kararı gerekir.

Veri mounted provider belleğindedir; sert yenileme demoyu sıfırlar. Logo en fazla 2 MB
PNG/JPEG/WebP yerel önizlemesidir; üretimde yükleme ve kısa ömürlü imzalı URL servisine bağlanır.
CSV/JSON yalnız sentetik veriyi indirir. Alt hesap/okul kapsamı, atomik doğrulama ve CSV
formül kaçışı testlidir. Subject veya özel sınıf kodu için yeni backend ucu varmış gibi davranılmaz.

Web/UI manifestleri ortak React tipini `~19.3.3` ile hizalar. Kök lockfile'ın bu iki importer
eşitlemesi lead'e aittir; bu PR sahiplik dışındaki lockfile'a dokunmaz. Final release onayı
ve mobil şartın docs hedefine taşınması lead kapsamındadır.
