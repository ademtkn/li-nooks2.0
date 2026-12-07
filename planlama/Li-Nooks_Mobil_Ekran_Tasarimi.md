# Li-Nooks 2.0 — Mobil Uygulama Ekran Tasarımı (Screen-by-Screen)

**Hazırlanma tarihi:** 6 Aralık 2026
**Kapsam:** Flutter ile geliştirilecek iOS + Android uygulamasının tüm ekranlarının ekran ekran tasarım şartnamesi. Telefon (dikey), tablet (dikey/yatay), katlanabilir cihazlar ve adaptif davranışlar dahil. Marka dili: mevcut koyu zemin + canlı renkler + **baykuş maskot**.

---

## 1. Kapsam ve Yöntem

Bu doküman; öğrenci (çocuk) ve veli deneyimini tek uygulamada (rol geçişli) tanımlar. Öğretmen/kurum panelleri web'de olduğu için burada yalnızca bağlantı noktaları belirtilir.

- Her ekran için: **Amaç · Düzen (wireframe) · Öğeler · Etkileşimler · Durumlar · Tablet uyarlaması.**
- Ekran kimlikleri geliştirici el kitabı için sabittir (S-01, P-04…).
- Wireframe'ler metin tabanlıdır; tasarımcıya geçirilecek görsel çalışmanın temelidir.

---

## 2. Tasarım Sistemi

### 2.1 Renkler

| Kullanım | Renk | Not |
|---|---|---|
| Marka koyu zemin (ana tema) | `#1B2430` / `#0F1520` | Mevcut siteden |
| Marka vurgu (CTA, aktif) | `#3399FF` (Directus proje rengi) | Butonlar, seçimler |
| Çocuk dostu ikincil | `#FFB400` (güneş), `#4CD97B` (başarı), `#FF6B81` (hata), `#9B5DE5` (coin/mor) | Oyun öğeleri |
| Metin | Koyu zeminde `#FFFFFF`, açık yüzeyde `#1A2430` | Kontrast AA/AAA |
| Coin / rozet | Altın `#FFC94D` | Para birimi görseli |
| Okuma modu (kitap) | Kağıt `#FBF6EC` + gece modu `#14181F` | Göz konforu |

### 2.2 Tipografi

- Başlıklar: yuvarlak, kalın (ör. Baloo 2 / Nunito — mevcut markaya yakın).
- Gövde: minimum 16sp; çocuk tarafında 18sp varsayılan.
- **"Büyük Yazı" modu:** tüm çocuk ekranları %125-150 ölçeklenebilir.
- Disleksi dostu font seçeneği (ayarlarda).

### 2.3 Bileşenler ve Kurallar

- Dokunma hedefi min **48×48 dp** (çocuk parmağı).
- Alt navigasyon: telefon **BottomNavigationBar (5 sekme)**, tablet **NavigationRail (solda)**.
- Kartlar: 16 dp yarıçap, hafif gölge; basılı durumda maskot tepkisi.
- Geri bildirim: hafif haptic + kısa ses (ayarlardan kapatılabilir).
- Çocuk alanında **dış bağlantı yok**, **reklam yok**, tüm satın almalar **veli kapısı (PIN/şifre)** arkasında.

### 2.4 Maskot Kullanım Kuralları

| Durum | Maskot pozu (varlık adı) |
|---|---|
| Karşılama / boş durum | `owl_wave` (mevcut `owl-wave.webp`) |
| Kitap keşfi | `owl_books` (mevcut) |
| Cihaz/tablet anlatımı | `owl_tablet` (mevcut) |
| Merak / ipucu | `owl_peek` (mevcut) |
| Tebrik / ödül | `owl_celebrate` (yeni üretilecek) |
| Okurken / yükleme | `owl_read` (yeni) |
| Uyku zamanlayıcısı | `owl_sleep` (yeni) |
| Hata / offline | `owl_sad` (yeni) |
| Arama | `owl_search` (yeni) |

Maskot animasyonlu Lottie/Rive varyantlarıyla (kanat çırpma, zıplama) ödül anlarında kullanılır.

---

## 3. Uygulama Haritası (Ekran Ağacı)

```
Splash (S-00) → Dil Seçimi (S-00b) → Giriş (S-01)
  ├─ ÇOCUK ALANI (5 sekmeli)
  │   ├─ Anasayfa (S-10) → Kitap Detay (S-14) → Okuyucu (S-15/S-15t)
  │   │                   → Liste ekranları (S-11 okunan/dinlenen/quizler)
  │   ├─ Keşfet / Reading Room (S-12) → Arama (S-13) → Detay/Video (S-14)
  │   ├─ Mağaza (S-20) → Satın Alma Onayı (S-21)
  │   ├─ Mesajlar (S-30) → Mesaj Detay (S-31)
  │   └─ Profil (S-40) → Rozetler (S-41) · Envanter (S-42) · Ayarlar (S-43) · Kelimelerim (S-44)
  │   Quiz: Giriş (Q-01) → Soru (Q-02) → Sonuç (Q-03)
  ├─ VELİ ALANI (Ebeveyn Kapısı S-90)
  │   ├─ Veli Ana (P-10) → Çocuk Ekle/Düzenle (P-11)
  │   ├─ Çocuk Detay/İlerleme (P-12)
  │   ├─ Ses Kaydı Akışı (P-20 → P-21 → P-22 → P-23)
  │   ├─ Süre Sınırı (P-30) · Abonelik (P-40) · Veli Ayarları (P-50)
  └─ Sınıfa Katıl (S-50, kodlu)
```

---

## 4. Ortak Ekranlar

### S-00 Splash
- **Amaç:** Marka anı + oturum kontrolü.
- **Düzen:** koyu zemin, ortada logo + `owl_wave`; altta sürüm no.
- **Mantık:** <600ms logo; token varsa doğrudan Anasayfa (S-10), yoksa Giriş (S-01). Offline'da indirilen kitaplara erişim devam eder.

### S-00b Dil Seçimi
- Tam ekran: "Til / Язык / Language" başlığı, 3 büyük bayraklı kart (KY/RU/EN), altta onay. İlk kurulumda zorunlu; sonra Profil → Ayarlar'dan değiştirilebilir. (i18n anında uygulanır.)

### S-01 Giriş / Profil Seçimi
- **Düzen:**

```
┌────────────────────────────┐
│   🦉  Merhaba!              │
│   Kim okuyacak?             │
│  ┌────────┐  ┌────────┐    │
│  │ [Ada]  │  │ [Emir] │    │
│  │ foto   │  │ foto   │    │
│  └────────┘  └────────┘    │
│  + Yeni Profil (veli kapısı)│
│                             │
│  ── Ebeveyn / Öğretmen girişi│
└────────────────────────────┘
```
- **Öğeler:** Çocuk kartları (foto, ad, yaş), "+ Yeni Profil" (PIN ister), alt linkler: "Ebeveynim" (S-90 kapısı), "Sınıf kodu ile katıl" (S-50).
- **Etkileşim:** Kart → PIN (4 hane, büyük sayı tuşları; 3 hata → bekleme). PIN doğru → Anasayfa.
- **Tablet:** Kartlar grid (2-4 sütun); PIN ekranı ortalanmış panel.

---

## 5. Çocuk Alanı — Ekran Ekran

### S-10 Anasayfa
- **Amaç:** PDF gereksinimleri: son okunan kitap, sayılar (okunan/dinlenen/quiz), Reading Room girişi, streak, mesaj rozeti.
- **Düzen:**

```
┌──────────────────────────────┐
│ 🦉 Merhaba Ada!      🔔(2)   │
│ ┌──────────────────────────┐ │
│ │ ▶ DEVAM ET  "Turnip"     │ │
│ │ [kapak] ▓▓▓░░ 6/11. sayfa│ │
│ └──────────────────────────┘ │
│ 📚 Okunan 12 · 🎧 Dinlenen 8 · ✅ Quiz 3 │
│ 🔥 Seri: 5 gün               │
│ ── Seviyene Göre ──────────  │
│ [📕][📗][📘][📙] →           │
│ ── Popüler ─────────────────  │
│ [📕][📗][📘][📙] →           │
│ ── Konular ─────────────────  │
│ [🐾 Hayvanlar][🚀 Bilim][🏰 Masallar]│
├──────────────────────────────┤
│ 🏠    🔍    🛍️    💬    👤    │
└──────────────────────────────┘
```
- **Öğeler:** Selamlama + bildirim zili (okunmamış rozeti); "Devam Et" kartı (kapak, sayfa ilerleme çubuğu, kaldığı yerden açar); sayaç satırı (3 kart, dokununca listelere gider: S-11); streak kartı; yatay kitap rafları ("Seviyene Göre", "Popüler", "Yeni", "Önerilen Video" — admin `home_sections`); konular ızgarası.
- **Durumlar:** İlk giriş → "Okumaya başla!" boş durum (owl_books + 3 öneri). Offline → yalnızca indirilenler raflarda, üstte ince "Çevrimdışı" şeridi. Yükleme → iskelet kartlar.
- **Tablet:** Selamlama sol üstte; raflar 2 satırlı grid'e dönüşür; sayaçlar genişler; NavigationRail solda.

### S-11 Sayaç Listeleri (Okunan / Dinlenen / Quiz'ler)
- Başlık + sekme filtreleri (3'lü); liste: kapak, başlık, tarih/süre, ilerleme; boş durum (owl_peek "Henüz yok!"); arama üstte. Tablet: 2 sütun grid.

### S-12 Keşfet / Reading Room
- **Amaç:** PDF: seviyeye göre, konuya göre, popüler, video.
- **Düzen:** Üstte arama çubuğu (S-13), seviye seçici chip'leri (L1-L12 + "Seviyem"), konu grid'i, "Popüler", "Yeni", "Video Bölümü" (yatay, oynat rozetli kartlar).
- **Etkileşim:** Chip → liste filtrelenir; konu → konu sayfası; video kartı → oynatıcı sheet (veli iznine bağlı yaş filtresi).
- **Tablet:** Solda konu/seviye paneli (split view), sağda içerik.

### S-13 Arama
- Büyük arama kutusu; "konuya göre akıllı arama" (başlıkta olmasa bile konu/tag eşleşmesi); sonuçlar: kitaplar + konular + videolar sekmeleri; boş sonuç → owl_search "Böyle bir kitap bulamadım, şunlara bak!" + öneriler. Sesli arama (mikrofon) opsiyonel.

### S-14 Kitap Detay
- Kapak (büyük), başlık, yazar, dil/seviye/yaş/okuma süresi çipleri, açıklama (kısa, "Devamını oku"), rozetler (seri, yeni), butonlar: **"Oku"** / **"Dinle"** (birincil) + İndir (çevrimdışı) + favori; alt kısım: "Bu kitapta quiz var (20 soru)" bilgisi; benzer kitaplar şeridi; ebeveyn sesi varsa "🎙️ Annenin sesi var" rozeti.
- Tablet: solda kapak paneli, sağda bilgiler (split).

### S-15 Okuyucu (telefon, dikey) ⭐
- **Düzen:**

```
┌──────────────────────────────┐
│ ‹  Turnip          6/11  ⚙Aa │  ← üst bar (otomatik gizlenir)
│ ┌──────────────────────────┐ │
│ │                          │ │
│ │   SAYFA GÖRSELİ + METİN  │ │
│ │  (sesli modda aktif      │ │
│ │   kelime VURGULU)        │ │
│ │                          │ │
│ └──────────────────────────┘ │
│  [◀ sayfa]      [sayfa ▶]    │  ← dokunma bölgeleri (görünmez)
├──────────────────────────────┤
│ ▶ 00:12 ────────●──── 01:45  │  ← kontrol barı (alta açılır)
│ 🐢1x  🎙️Anne|Anlatım  🔤 ⏰ 🌙│
└──────────────────────────────┘
```
- **Öğeler:** Üst bar: geri, başlık (küçülür), sayfa sayacı, ayar (Aa); sayfa alanı (görsel + metin katmanı); dokunma bölgeleri: sol %30 önceki, sağ %70 sonraki, orta alta dokun → kontrol barı.
- **Kontrol barı:** Çal/duraklat; sayfa ses ilerleme çubuğu; hız (0.5x-2x); anlatıcı seçici (Anlatım / Ebeveyn sesi — varsa); **mod anahtarı** "🔊 Bana Oku / 🤫 Kendim Okuyayım"; sözlük modu (🔤); uyku zamanlayıcısı (🌙 5/10/20dk); parlaklık.
- **Etkileşimler:** Sayfa çevirme animasyonu (kaydırmalı + düğmeli); sesli modda vurgu senkronu (kelime/cümle renk geçişi); kelimeye dokun → sözlük (S-16); kitap sonu → özet katmanı (S-17).
- **Durumlar:** Yükleniyor (owl_read + "Sayfalar hazırlanıyor"); offline (indirilenler sorunsuz); ses yoksa "ses yok" rozeti; indirme ilerleme halkası.
- **Tablet dikey:** aynı düzen, kontrol barı alt kenarda daha geniş.

### S-15t Okuyucu (tablet, yatay — çift sayfa) ⭐
```
┌──────────────────────────────────────────────┐
│ ‹ Turnip                             6-7/11 Aa│
│ ┌───────────────┐   ┌───────────────┐        │
│ │  SOL SAYFA    │   │  SAĞ SAYFA    │        │
│ │  (6)          │   │  (7, aktif)   │        │
│ └───────────────┘   └───────────────┘        │
│ ▶ 00:12 ──●────────── 01:45  🐢1x 🎙️ 🔤 ⏰ 🌙│
└──────────────────────────────────────────────┘
```
- Sol sayfa sola, sağ sayfa sağa çevirir; aktif (sesli) sayfa vurgu çerçevesi taşır; dikey moda dönünce tek sayfaya geçer (durum korunur).

### S-16 Sözlük (popup sheet)
- Kelime, seviyeye uygun tanım + görsel, telaffuz butonu, "📖 Kelimelerime Ekle". Çocuk dostu dil; alt sayfa yüksekliği %40; dışarı dokununca kapanır.

### S-17 Kitap Sonu Özeti
- Katman: "Kitabı bitirdin! 🎉" (owl_celebrate), okunan sayfa/süre özeti, kazanılan coin animasyonu (+N 🪙), varsa quiz CTA'sı "Quiz'e Geç" (Q-01), yoksa "Bitir" → Anasayfa; paylaşım yok (çocuk güvenliği).

### S-20 Mağaza
- Üstte coin bakiyesi (🪙 250); sekmeler: Avatarlar · Arka Planlar · Karakterler; kart grid'i: görsel, fiyat; durum rozetleri (Satın Alınabilir / Sahip / Kullanımda); satın alma onay sheet'i (S-21) → coin düşer, "giy" seçeneği.
- Tablet: 3-4 sütun; solda bakiye paneli.

### S-21 Satın Alma Onayı
- Sheet: ürün görseli, fiyat, "Satın Al" (coin) + iptal; yetersiz bakiye → "Yeterli coin yok — okuyarak kazanabilirsin!" (owl_peek) + "Nasıl coin kazanırım?" linki.

### S-30 Mesajlar / S-31 Mesaj Detay
- Liste: gönderen (Sistem 🦉 / Öğretmen / Admin), konu, zaman, okunmamış nokta; detay: balonlar, metin boyutu ayarlı; yanıt yok (tek yönlü) — PDF'e uygun.

### S-40 Profil (Account)
- Üst kart: avatar, ad, seviye, coin, streak; liste: Rozetlerim (S-41), Envanterim (S-42), Kelimelerim (S-44), Ayarlar (S-43), Yardım, "Ebeveyn Alanı" (S-90 kapısı), Çıkış (PIN ister).
- **Ayarlar (S-43):** Yazı boyutu, disleksi fontu, ses/haptic aç-kapa, dil, okuma modu teması (kağıt/gece), animasyon azaltma (erişilebilirlik), gizlilik özeti.

### S-41 Rozetler / S-42 Envanter / S-44 Kelimelerim
- Rozetler: kazanılanlar renkli, kilitliler soluk + "nasıl kazanılır" ipucu; Envanter: satın alınan avatar/arka plan/karakter, "kullan" aksiyonu; Kelimelerim: sözlükten eklenen kelimeler, kart destesi.

### S-50 Sınıfa Katıl
- Sınıf kodu girişi (büyük harf kutuları) → doğrulama → "4A sınıfına katılacaksın (Okul: Greenwood)" onayı → başarı (öğretmene istek gider — `class_join_request`); hatalı kod durumu.

### Quiz Akışı
- **Q-01 Quiz Giriş:** başlık, soru sayısı, puan/geçme bilgisi, "Başla"; çıkışta "Emin misin?" (ilerleme kaybolur uyarısı).
- **Q-02 Soru Ekranı:** üstte ilerleme noktaları; soru metni (+görsel); 4 şık veya Doğru/Yanlış kartları; seçim → geri bildirim (yeşil doğru / kırmızı yanlış + doğru cevap vurgusu — renk + ikon birlikte, renk körlüğü güvenli); "Sonraki" otomatik.
- **Q-03 Sonuç:** skor yüzdesi, yıldız (1-3), kazanılan coin animasyonu, yeni rozet varsa rozet kartı (owl_celebrate + konfeti), "Tekrar Dene" / "Bitir". Tablet: soru kartı ortalanmış, genişlik sınırı 600dp.

---

## 6. Veli Alanı — Ekran Ekran

### S-90 Ebeveyn Kapısı
- Çocuk alanından "Ebeveyn Alanı"na geçişte: e-posta/kullanıcı adı + şifre (veya biyometri, kayıtlıysa). Amaç: çocuğun ayarlara/ödeme alanına girememesi.

### P-10 Veli Ana Ekranı
```
┌──────────────────────────────┐
│ 👨👩👧 Aile Panosu         ⚙ │
│ ┌───────────┐ ┌───────────┐ │
│ │ Ada  ·9   │ │ Emir ·7   │ │
│ │ bugün 12dk│ │ bugün 8dk │ │
│ └───────────┘ └───────────┘ │
│ + Çocuk Ekle                 │
│ ── Hızlı İşlemler ─────────  │
│ 🎙️ Ses Kaydı   ⏰ Süre Sınırı│
│ 💳 Abonelik     🔑 PIN Yönetimi│
└──────────────────────────────┘
```
- Çocuk kartları: bugünkü okuma süresi, son kitap, haftalık mini grafik; karta dokun → P-12. Tablet: kartlar 2-4 sütun, sol menü.

### P-11 Çocuk Ekle / Düzenle
- Ad, yaş (doğum yılı), seviye (önerilen L1-L12 seçici), avatar, PIN (4 hane, iki kez), sınıf kodu (opsiyonel); kaydet → profil oluşur (gizlilik: yalnız gerekli alanlar).

### P-12 Çocuk Detay / İlerleme
- Sekmeler: **Özet** (süre, kitap, quiz, streak, rozetler), **Kitaplık** (okunan/indirilenler), **Etkinlik** (zaman çizelgesi — günlük loglar), **Sınırlar** (süre, yaş filtresi). "Rapor indir" (PDF) opsiyonel.

### P-20 → P-23 Ses Kaydı Akışı (imza özellik)
- **P-20 Kitap Seç:** kütüphane listesi; kaydedilmiş kitaplarda "Kaydın var ✓" rozeti; dil filtresi.
- **P-21 Kayıt Hazırlığı:** sayfa aralığı seçimi (1..n), mikrofon izni, sessiz ortam uyarısı, "Ses testi" (kulaklık önerisi).
- **P-22 Kayıt:** büyük mikrofon butonu, canlı dalga formu, sayfa önizlemesi (kaydedilen sayfa görünür), sayaç, sayfa otomatik/düğmeyle ilerletme, duraklat/devam, "Bu sayfayı yeniden kaydet".
- **P-23 Onay & Yayınla:** sayfa sayfa dinleme listesi (çal, yeniden kaydet, sil), "Çocuğumun kitaplığına ekle" → gizlilik notu ("Bu kayıt yalnızca çocuğunuzun profilinde görünür") → başarı (owl_celebrate).

### P-30 Süre Sınırı (Parental Control)
- Günlük okuma süresi (seçici 15/30/60/120dk, "sınırsız"), uyku saati (gece modu), hafta içi/hafta sonu profilleri; süre dolunca çocuk tarafında "Bugünlük bu kadar! Yarın görüşürüz 🦉" ekranı.

### P-40 Abonelik
- Mevcut plan kartı (durum, yenileme tarihi), planlar (Aylık 100 som / Yıllık 850 som — bölgesel fiyat), IAP satın alma, "Satın Alımları Geri Yükle", kod gir (kupon/kurum kodu), Şartlar/Gizlilik linkleri; okul hesabıysa "Kurumunuz tarafından sağlanıyor" etiketi.

### P-50 Veli Ayarları
- Hesap (e-posta, şifre), bildirim tercihleri (haftalık özet, yeni kitap, quiz sonucu), dil, uygulama kilidi (biyometri), çocuk verisi yönetimi (veri indir / profil sil — GDPR uyumu), oturumu kapat.

---

## 7. Tablet Uyarlamaları (Breakpoint Tablosu)

| Özellik | Telefon (<600dp) | Küçük tablet (600-840dp) | Büyük tablet (>840dp) |
|---|---|---|---|
| Navigasyon | BottomNavigationBar | NavigationRail (solda) | NavigationRail + üst başlık |
| Okuyucu (dikey) | Tek sayfa | Tek sayfa (geniş) | Tek sayfa (geniş) |
| Okuyucu (yatay) | — | **Çift sayfa** (S-15t) | Çift sayfa + kenar paneli |
| Raflar | 1 satır yatay | 2 satır | 3 satır grid |
| Mağaza | 2 sütun | 3 sütun | 4 sütun |
| Çocuk kartları | Liste | 2 sütun | 4 sütun |
| Keşfet | Tek sütun | Split: solda filtreler | Split + geniş içerik |
| PIN/Şifre ekranları | Tam ekran | Ortalanmış panel | Ortalanmış panel |
| Quiz | Tam genişlik | Ortalanmış ≤600dp kart | Ortalanmış ≤600dp kart |

- **Katlanabilir cihazlar:** Açık durumda ≥840dp kuralları; yarı açıkta split-view davranışı; dönüşte okuyucu sayfa konumu korunur.
- **Çoklu pencere (iPad):** Split'te kompakt kurallar uygulanır.

---

## 8. Ortak Durumlar (State'ler)

| Durum | Tasarım |
|---|---|
| Boş (kategori/raflar) | Maskot + "Yeni kitaplar yolda!" + 1 öneri kartı |
| Offline | Üstte ince sarı şerit "Çevrimdışı — indirilenler görüntüleniyor"; indirilmemiş kitaplar soluk + "İndir" |
| Hata | owl_sad + "Bir şeyler ters gitti" + "Tekrar Dene" |
| Yükleme | İskelet kartlar (shimmer) + owl_read |
| İlk kurulum | Onboarding (3 adım: kitap seç, oku/dinle, ödül kazan — maskot anlatır) |
| Süre doldu | owl_sleep "Bugünlük bu kadar!" ekranı (P-30'a bağlı) |
| Sürüm zorunlu | Tam ekran güncelleme kartı (`app_versions` force flag) |

---

## 9. Erişilebilirlik ve Çocuk Güvenliği Kuralları

- Tüm etkileşimler için ekran okuyucu etiketleri (Flutter Semantics); quiz geri bildirimi renk + ikon birlikte; animasyon azaltma seçeneği; kontrast AA+.
- Çocuk alanında: dış link yok, reklam yok, paylaşım yok; ödeme/ayarlar PIN/şifre kapısında; kişisel veri ekranlarında minimum alan.
- Veli onayı olmadan kişiselleştirilmiş öneri yalnızca yaş/seviye bazlı (gizlilik uyumu).

---

## 10. Kritik Akış Diyagramları

**Okuma → Quiz → Ödül akışı:**

```mermaid
flowchart LR
    A[Anasayfa] --> B[Kitap Detay]
    B --> C{Oku / Dinle}
    C --> D[Okuyucu S-15]
    D --> E[Kitap Sonu Özeti S-17]
    E --> F{Quiz var mı?}
    F -- evet --> G[Q-01 Giriş]
    G --> H[Q-02 Sorular]
    H --> I[Q-03 Sonuç]
    I --> J[Coin + Rozet Animasyonu]
    F -- hayır --> J
    J --> A
```

**Veli ses kaydı akışı:**

```mermaid
flowchart LR
    A[P-10 Hızlı İşlem] --> B[P-20 Kitap Seç]
    B --> C[P-21 Hazırlık + Ses Testi]
    C --> D[P-22 Kayıt]
    D --> E[P-23 Dinle & Onayla]
    E --> F[Çocuk Kitaplığına Ekle]
    F --> G[Okuyucuda 'Ebeveyn Sesi' seçeneği]
```

**Satın alma akışı (çocuk):**

```mermaid
flowchart LR
    A[Mağaza S-20] --> B{Coin yeterli?}
    B -- evet --> C[S-21 Onay Sheet]
    C --> D[Coin düşer + animasyon]
    D --> E[Ürün 'Kullanımda']
    B -- hayır --> F[owl_peek: Nasıl kazanırım?]
    F --> G[Anasayfa okuma CTA]
```

---

## 11. Geliştirici El Kitabı Notları

- Rotalar (`go_router`): `/splash`, `/lang`, `/login`, `/kid/home`, `/kid/explore`, `/kid/search`, `/kid/book/:id`, `/kid/reader/:id`, `/kid/store`, `/kid/messages`, `/kid/profile`, `/quiz/:id`, `/parent/home`, `/parent/record/:bookId`, `/parent/subscription`…
- Varlık adları: `owl_wave|books|tablet|peek|celebrate|read|sleep|sad|search` (Lottie/Rive + PNG fallback).
- Durum yönetimi: Riverpod; kitap sayfaları `PageController` ile, ses `just_audio` + vurgu verisi (sayfa → zaman damgaları JSON'u) backend'den.
- Çevrimdışı: Hive/Isar (indeks, ilerleme, PIN hash) + indirilen medya klasörü; senkron kuyruğu bağlantı gelince çalışır.
- Tüm satın almalar veli kapısı arkasında; IAP ürün ID'leri her iki mağazada eşlenir.

---

*Bu doküman tasarım ekibi için temel şartnamedir; her ekranın görsel mockup'ları (Figma) bu yapı üzerine kurulmalıdır. Öğretmen/kurum web panelleri ayrı dokümanda ele alınmıştır.*
