# 21 — Orijinal Platform Referansı ve Tasarım İterasyonu (9 Aralık)

**Karar:** Sıfırdan yeni bir görsel dil dayatmıyoruz. **Orijinal platformlar** (li-nooks.com)
referans alınacak; iyi olan akışlar korunup üzerine iyileştirme yapılacak.

| Yüzey | Karar | Referans |
|---|---|---|
| Öğretmen paneli | Orijinal daha kullanışlı → onun IA'sı temel alınır | https://li-nooks.com/login → /dashboard |
| Kurum (okul) paneli | Orijinal daha etkili → onun IA'sı temel alınır | https://li-nooks.com/deputy-dashboard |
| Admin (Book Studio) | Bizimki daha kullanışlı → korunur, sadece görsel rötuş | apps/admin |
| Mobil uygulama | Orijinal uygulama akışlarına dönülür | TestFlight derlemesi |

---

## 1) Orijinal öğretmen paneli — IA (canlı siteden çıkarıldı)

Ekran: `/login` → `/dashboard`. Veri kaynakları: `classroom`, `kids_profile`, `Assignments`, `tl_books`, `tl_report`.

Bölümler (sırayla):
1. **Login Instructions** — "Sınıf kodunuzla giriş yapın" talimatı + kopyala düğmesi
2. **Recent Assignments** — son ödevler (kitap, sınıf, durum: Overdue/…)
3. **Recent Student Activity** — son okuyan öğrenciler (öğrenci, kitap, zaman: Today/Earlier this week)
4. **Create an Assignment** — kitap seç → sınıf/öğrenci → tarih → ata (diyalog)
5. **Class and Account Settings** — sınıf/hesap ayarları
6. **Go to Download** — uygulama indirme yönlendirmesi

## 2) Orijinal kurum paneli — IA (canlı siteden çıkarıldı)

Ekran: `/deputy-dashboard`. Bölümler:
1. **School Overview Dashboard** — genel kartlar: Books Read, Students, Classes, Teachers
2. **School Statistics** — okuma/dinleme/sayfa/quiz metrikleri
3. **Manage Classes** — sınıf listesi + **Add Class** (ad, sınıf kodu, öğretmen, dil, kayıt sayısı — "Current enrollment")
4. **Manage Teachers** — öğretmen listesi + **Teacher Profile** (Subject, Classes Teaching, Email, Phone)
5. **Assignments** — okul geneli ödev listesi
6. **School Reports** — okul raporları
7. **Profile Settings** — okul adı, **School Logo**, Email, Phone
8. **Subscription** — "Premium subscription", "Expires on / Expired on", "No subscription yet"

## 3) Orijinal uygulama — giriş akışı (kullanıcı tanımı)

- **Login** ekranı: **Bireysel giriş** (giriş yap / kayıt ol)
- **Student & Educators**: kurum girişi — **Sınıf kodu** (test: `1111`)
- Bireysel test hesabı: **Tkn / 1234**
- Çocuk profili: **Ada's** — **şifresiz** (PIN yok) → doğrudan içeri girer

Veri doğrulaması (salt okunur, eski Directus): Ada's → `kids_profile id=1720, age=9, class_code=1111,
profile_pin=null`; sınıf 1111 → `classroom 4A, teacher 232`.

## 4) Parite kontrol listesi (Codex uygular, Grok test eder)

| # | Alan | Orijinal davranış | Yeni sistemde beklenen |
|---|---|---|---|
| P1 | Öğretmen girişi | Sınıf kodu talimatı + kopyala | Aynı, ama daha temiz görsel |
| P2 | Öğretmen: son ödevler | Liste + durum | Aynı + filtre |
| P3 | Öğretmen: son aktivite | Öğrenci/kitap/zaman | Aynı + günlük özet |
| P4 | Öğretmen: ödev oluştur | Kitap + hedef + tarih | Aynı, tek ekranda |
| P5 | Kurum: genel kartlar | Books/Students/Classes/Teachers | Aynı |
| P6 | Kurum: sınıf yönetimi | Add Class + enrollment | Aynı + dil atama |
| P7 | Kurum: öğretmen yönetimi | Profil detayı | Aynı |
| P8 | Kurum: abonelik | Süre/bitiş | Aynı + plan yükseltme |
| P9 | Kurum: ayarlar | Okul logosu, iletişim | Aynı |
| P10 | Mobil: iki kapılı giriş | Bireysel + Student & Educators | Aynı |
| P11 | Mobil: sınıf kodu | 1111 ile giriş | Aynı, PIN'siz profil (Ada's) |
| P12 | Mobil: bireysel | Giriş/Kayıt | Aynı + Google/Apple |

---

## A) CODEX — Tasarım İterasyonu Görevi

```
GÖREV: Yeni tasarım turu. Sıfırdan görsel dil değil, ORİJİNAL platformların iyi akışlarını
koruyup üzerine iyileştirme. Referans: https://li-nooks.com/login (öğretmen) ve
https://li-nooks.com/deputy-dashboard (kurum). Admin tasarımımız kullanışlı — KORUNUR.

SAHİPLİĞİN: apps/web, apps/admin, packages/ui (apps/mobile'a sadece tasarım şartı; kod yazma).
ÖNCE OKU: docs/21 (bu dosya — IA ve parite listesi), docs/18 (tasarım yönü), docs/16.

YAPILACAKLAR (sırayla):
1. Öğretmen paneli (/dashboard): orijinal IA'yı birebir al — Login Instructions (sınıf kodu +
   kopyala), Recent Assignments (durum: Overdue…), Recent Student Activity (öğrenci/kitap/zaman),
   Create Assignment (tek diyalog: kitap + sınıf/öğrenci + tarih), Class & Account Settings.
   Görsel: sakin, profesyonel; orijinalden daha temiz ama aynı bilgi mimarisi.
2. Kurum paneli (/deputy-dashboard): School Overview kartları (Books Read, Students, Classes,
   Teachers), School Statistics, Manage Classes (+ Add Class: ad, kod, öğretmen, dil, enrollment),
   Manage Teachers (Subject, Classes Teaching, Email, Phone), Assignments, School Reports,
   Profile Settings (okul logosu, iletişim), Subscription (durum/bitiş/plan yükseltme).
3. Admin: mevcut Book Studio korunur; yalnızca görsel rötuş (tutarlılık). Davranış değiştirme.
4. Mobil tasarım şartı (docs/18a): giriş ekranını iki kapılı yap — "Bireysel Giriş" ve
   "Öğrenci & Kurum (sınıf kodu)" — orijinal uygulamadaki gibi. DeepSeek bunu kodlar.
5. Her PR'da before/after ekran görüntüsü; typecheck + test yeşil.

BİTTİ: Öğretmen ve kurum panelleri orijinal akışlarla parite + daha temiz görsel; admin korunmuş;
mobil şart güncel; PR açık.
```

## B) GROK — Test Görevi (yeni tur)

```
GÖREV: Bu turda PARİTE ve REGRESYON testi. Referans: docs/21 §4 parite listesi (P1–P12).

1. Orijinal sayfaları aç: https://li-nooks.com/login (öğretmen, mslana/123456) ve
   https://li-nooks.com/deputy-dashboard (greenwood/12345) — bölüm bölüm fotoğrafla.
2. Yeni panellerle karşılaştır: her P maddesi için "var / eksik / farklı" işaretle; farkı yaz.
3. Regresyon: önceki test planındaki (docs/19) tüm akışları yeniden çalıştır; kırılan var mı?
4. Mobil web (http://localhost:8082): iki kapılı giriş + sınıf kodu 1111 + Ada's (şifresiz)
   akışını test et.
5. Bulgular: docs/bugs.md (Kritik/Orta/Düşük + ekran görüntüsü). Haftalık özet: docs/19 sonu.

KURAL: Kod yazmıyorsun; yalnızca docs/19 ve docs/bugs.md. Test ortamı: web 3000, admin 8081,
mobil web 8082, api 3001.
```

## C) DEEPSEEK — Bu Turda Yapılanlar

- Mobil giriş ekranı **iki kapılı** yapıya çevrildi: Bireysel Giriş (e-posta/şifre, kayıt) ve
  Öğrenci & Kurum (sınıf kodu 1111 → Ada's şifresiz giriş). TestFlight'taki orijinal akışla uyumlu.
