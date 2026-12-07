# Li-Nooks 2.0 — Sıfırdan Yeniden İnşa: Ürün, Mimari ve Yol Haritası

**Hazırlanma tarihi:** 6 Aralık 2026
**Kapsam:** Mevcut sistemin (web + iOS/Android + admin) tümüyle yeniden yazılması; rakiplerle yarışabilir, temiz ve kullanışlı bir platform tasarımı. Mevcut ana site stili ve **baykuş maskot** korunacak.

---

## 1. Yönetici Özeti

Mevcut li-nooks sistemi; Directus'un ham haliyle admin paneli olarak kullanılması, istemci tarafında çalışan sahte kimlik doğrulama, herkese açık çocuk verisi ve 7 kitaplık içerik ile **rakiplerle yarışamayacak durumda**. Bu doküman, sistemi **sıfırdan** aşağıdaki ilkelerle yeniden kurmayı planlar:

- **Tek, temiz backend:** Laravel 13 + PostgreSQL. Tüm iş kuralları (giriş, coin, quiz değerlendirme, abonelik, raporlar) sunucuda.
- **Kullanışlı admin:** Filament 4 ile inşa edilen "Book Studio" — kitap sayfalarını ve ses dosyalarını tek akışta, sürükle-bırak ile yerleştiren sihirbaz. (Mevcut şikayetin doğrudan çözümü.)
- **Yarışmacı okuyucu:** Sayfa animasyonu, sesli okuma ile kelime/cümle vurgusu, "bana oku / kendim okuyayım" modları, sözlük, offline, quiz ve coin ödüllü akış (Epic!/Raz-Kids/Readmio paritesinde).
- **Dört rol + veli:** Öğrenci (mobil + web), veli, öğretmen, kurum, admin — PDF gereksinimlerinin tamamı karşılanacak.
- **Marka mirası:** Ana sitenin tasarım dili ve baykuş maskot korunur; yeni arayüzler aynı görsel dile göre genişletilir.

**Zamanlama:** MVP (admin + öğrenci okuyucu + veli + temel öğretmen) ~4-5 ay; PDF'teki tüm gereksinimler + ödeme + oyunlaştırma ile **~8-10 ay**. Eski sistem yenisine geçiş tamamlanana kadar paralel çalışır.

---

## 2. Hedefler ve Tasarım İlkeleri

1. **Güvenlik sıfırdan doğru:** Hash'lenmiş şifreler, sunucu tarafı oturumlar, rol + sahiplik bazlı yetkilendirme, çocuk verisi gizliliği (COPPA/GDPR uyumlu ilkeler), tam denetim kaydı.
2. **Kullanılabilirlik önce:** İçerik ekibi bir kitabı (sayfalar + sesler + quiz) eğitim almadan yükleyebilmeli; öğretmen 3 tıkla ödev atayabilmeli; çocuk 2 tıkla kitap açabilmeli.
3. **Performans:** Kitap açılışı <2 sn, sayfa çevirme <100 ms, offline çalışma, düşük bant genişliğinde CDN.
4. **Ölçeklenebilirlik:** 300+ kitap, 100.000 kullanıcı hedefine uygun veri modeli ve altyapı.
5. **Tek kod, tek gerçek:** İş kuralları yalnızca backend'de; istemciler ince.
6. **Marka sürekliliği:** Baykuş maskot ve mevcut ana site stili korunur, ürün içinde tutarlı kullanılır.

---

## 3. Marka ve Tasarım Mirası (Korunacaklar)

Mevcut li-nooks.com'dan korunacak varlıklar:

| Varlık | Mevcut | Yeni sistemde kullanımı |
|---|---|---|
| **Baykuş maskot** | `owl-wave.webp`, `owl-books.webp`, `owl-tablet.webp`, `owl-peek.webp` | Onboarding, boş durumlar (empty states), rozet/ödül anları, hata sayfaları, yükleme ekranları |
| Logo | `li-nooks-logo-white.png` | Aynen korunur; dark/light varyantları eklenir |
| Uygulama ikonu | `app-icon.png` | Korunur (gerekirse hafif iyileştirme) |
| Görsel dil | Koyu zemin, canlı renkler, yuvarlak kartlar, yaş grupları (3-5, 6-8, 9-11, 12-14) | Yeni öğrenci/öğretmen/kurum arayüzlerine taşınır |
| Dil seçimi | EN / RU / KY | Tüm ürün geneline uygulanır (i18n) |
| Slogan/tanıtım dili | "The #1 Platform for Kids Books" | Korunur; içerik sayısı gerçeğe uygun güncellenir |

**Kural:** Maskot, öğrenci deneyiminin "arkadaşı" rolünü alır (rehberlik, tebrik, teşvik). Öğretmen/kurum/admin panelleri ise profesyonel ve sade kalır — maskot yalnızca hafif dokunuşlarla kullanılır.

---

## 4. Rakip Analizinden Çıkan Dersler

Önceki çalışmadaki rakip analizi ([Epic!](https://www.getepic.com/in/schoolplus), [Raz-Kids](https://www.raz-kids.com/), [Reading Eggs](https://apps.apple.com/hk/app/reading-eggs-learn-to-read/id726696040), [Readmio](https://apps.apple.com/us/app/readmio-read-aloud-books/id1473021827), [Vooks](https://info.vooks.com/vooks-faq), [Ello](https://apps.apple.com/us/app/ello-reading-math-tutor/id6739630070), [Khan Academy Kids](https://apps.apple.com/tm/app/khan-academy-kids/id1378467217), [Свет](https://xn--80aacacvtbthqmh0dxl.xn--p1ai/news/pochitaj-mne-ozvuchivajte-lyubimoe-proizvedenie-iz-kollekcii-prilozheniya-svet-i-delites-s-blizkimi/)) ışığında **yarışmak için zorunlu özellikler**:

| Rakip gücü | Bizim karşılığımız (2.0) |
|---|---|
| Epic!: 40k kitap + kişisel öneri + okul ücretsiz | 300+ hedefli içerik + öneri motoru (kural bazlı → AI) + okul odaklı fiyatlandırma |
| Raz-Kids: 29 seviyeli okuma, öğretmen atama, kayıt, quiz, rapor | Seviye sistemi (L1-L12), öğretmen seviye ataması, quiz, sınıf raporları |
| Reading Eggs: öğrenme yolu, ödül ekonomisi (altın yumurta) | Coin ekonomisi + rozet + mağaza |
| Readmio: ebeveyn ses kaydı + ses efektleri | Ebeveyn ses kaydı (imza özellik) + sayfa ses efektleri |
| Vooks: animasyonlu kitaplar + çalışma kağıtları | Video bölümü + öğretmen materyalleri (2. aşama) |
| Ello / Microsoft Reading Coach: AI dinler, düzeltir | Uzun vade: AI okuma koçu |
| Свет: "Почитай мне" ebeveyn seslendirme | Aynı + okul içinde kullanım |

**Farklılaştırıcılarımız (rakiplerin bu pazarda sunmadığı):**
1. KY/RU/EN üç dil tek platform + okul katmanı (Epic/Raz-Kids Orta Asya'da yok).
2. Kurum (okul) paneli + **sınıflar arası okuma yarışmaları**.
3. Uygun yerel fiyat (100-850 som) ve okul lisansları.
4. Kırgızistan devlet programlarıyla uyum (222 milyon som'luk Kırgızca içerik bütçesi — [24.kg](https://24.kg/article/multiki-shou-i-prilozheniya-na-kyrgyzskij-yazyk-vydelyat-eshe-222-milliona), [Gazeta.kg](https://gazeta.kg/policy/228957-multiki-shou-i-prilozhenija-na-kyrgyzskij-jazyk-vydeljat-eshe-222-milliona.html)).

---

## 5. Ürün Vizyonu ve Modül Haritası

```
                         ┌──────────────────────────────┐
                         │        Lİ-NOOKS 2.0          │
                         └──────────────────────────────┘
   Admin (Filament)         Öğretmen (Web)         Kurum (Web)          Veli (Mobil/Web)
   • Book Studio            • Sınıf & öğrenci      • Okul istatistik     • Çocuk profilleri
   • Kütüphane & yayın      • Ödev & quiz          • Sınıf/öğretmen yön. • Ses kaydı
   • Araçlar (dil, seviye,  • Raporlar             • Dil atamaları       • Okuma takibi
     yazar, kategori…)      • Mesajlar             • Raporlar            • Süre sınırı
   • Kurumlar & abonelik    • Sıralama             • Yarışmalar          • Abonelik
   • Wallet & ödeme                              + Öğrenci (Mobil + Web)
   • İçerik & bildirim                            • Okuyucu (sesli/vurgu/offline)
                                                  • Reading Room & quiz
                                                  • Coin, rozet, mağaza
                                                  • Mesajlar & profil
```

**Modüller:** Kimlik & roller · Kütüphane/Book Studio · Okuyucu · Quiz · Reading Room · Oyunlaştırma (coin/rozet/mağaza) · Ödev · Mesajlaşma/Bildirim · Raporlama · Abonelik/Ödeme · İçerik yönetimi (ana sayfa bölümleri) · Sürüm yönetimi.

---

## 6. Teknoloji Seçimi

### 6.1 Backend — **Öneri: Laravel 13 + PostgreSQL**

| Kriter | Laravel 13 | NestJS (TS) | Supabase/BaaS |
|---|---|---|---|
| Admin paneli hızı | ✅ **Filament 4 hazır panel** | ❌ Kendin yap | ⚠️ Studio yetersiz |
| Kimlik & roller | ✅ Sanctum + Policy | ⚠️ Kendin yap | ⚠️ RLS karmaşık |
| Ödeme/abonelik | ✅ Cashier, kuyruklar | ⚠️ Stripe SDK | ❌ Edge fn |
| Raporlama/agregasyon | ✅ Eloquent + cache | ✅ | ❌ |
| Kuyruk/arşiv (ses işleme) | ✅ Horizon | ✅ BullMQ | ⚠️ |
| Ekip dili | ⚠️ PHP öğrenme eğrisi | ✅ JS bilgisi devam | ✅ |

- Laravel 13 (Mart 2026, güvenlik desteği 2028'e kadar — [resmi sürüm notları](https://laravel.com/framework/docs/13.x/releases)) + **Filament 4.1** ([Laravel News duyurusu](https://laravel-news.com/filament-v4-is-stable), [v4.1 yenilikleri](https://laravel-news.com/index.php/filament-v41-is-here)).
- Auth: Laravel Sanctum (SPA + mobil bearer token); roller: öğrenci/veli/öğretmen/kurum/admin.
- Kuyruklar: sayfa görseli optimizasyonu, EPUB→sayfa dönüşümü, TTS üretimi, toplu mesaj.
- Neden Filament > Directus: Şikayet edilen "kitap + ses yerleştirme" akışı Directus'ta ham form alanları; Filament'te özel çok adımlı sihirbaz (wizard), sürükle-bırak, önizleme ve toplu işlemler kodla yazılır; aynı zamanda standart CRUD ekranları (yazar, kategori, seviye, planlar) dakikalar içinde oluşur.

**Alternatif:** Ekip kesinlikle TypeScript'te kalmak isterse NestJS + Refine/özel admin — ancak admin geliştirme süresi kabaca 2-3 kat uzar.

### 6.2 Web — Next.js (mevcut stille devam)

- Ana site: mevcut tasarım birebir korunur (stil + maskot); Next.js App Router ile yeniden organize edilir.
- Öğrenci web bölümü, öğretmen ve kurum panelleri aynı Next.js uygulamasında; backend API'sine bağlanır.
- SEO: kitap/kategori sayfaları SSR.

### 6.3 Mobil — **Öneri: Flutter (iOS + Android)**

| Kriter | Flutter | React Native (Expo) |
|---|---|---|
| Mevcut ekip deneyimi (mevcut uygulama buna işaret ediyor) | ✅ | ❓ |
| Sayfa çevirme animasyonu, görsel zenginlik | ✅ | ⚠️ |
| Ses senkronu + offline medya | ✅ (just_audio vb.) | ✅ |
| Tek kod tabanı | ✅ | ✅ |
| Mağaza onayları | ✅ | ✅ |

Öğrenci/veli uygulaması Flutter ile sıfırdan, **temiz mimariyle** (feature-first, Riverpod/Bloc, repository pattern) yazılır. Web öğrenci deneyimi ayrıca Next.js'te olacağı için Flutter Web zorunluluğu yoktur.

### 6.4 Altyapı

- **Veritabanı:** PostgreSQL 17 (RDS veya yönetilen); Redis (cache + kuyruk).
- **Dosyalar:** Tek AWS S3 bucket (`linooks-prod`) + CloudFront CDN; imzalı URL'ler (kitaplar yalnızca yetkili oturumlara).
- **Sunucular:** Docker + GitHub Actions CI/CD; dev / staging / prod ortamları; Terraform (opsiyonel).
- **Gözlemlenebilirlik:** Sentry (web+mobil+backend), PostHog (ürün analitiği), Prometheus/Grafana veya SaaS (Better Stack) logları.
- **E-posta/SMS:** Mailgun/SES; bölgesel SMS sağlayıcı (opsiyonel).

---

## 7. Hedef Mimari

```mermaid
flowchart TB
    subgraph Clients
        M[Flutter iOS/Android\nÖğrenci + Veli]
        W[Next.js Web\nAna site + Öğrenci Web + Öğretmen + Kurum]
        A[Filament Admin\nBook Studio + Yönetim]
    end
    subgraph Backend
        API[Laravel 13 REST API\nAuth • İş kuralları • Raporlar]
        Q[Redis Kuyruklar\nGörsel optimizasyonu • EPUB dönüşümü • TTS • Toplu mesaj]
        CRON[Zamanlayıcılar\nAbonelik yenileme • Sürüm kontrolü]
    end
    subgraph Data
        PG[(PostgreSQL 17)]
        RD[(Redis)]
        S3[AWS S3 + CloudFront CDN\nkitap sayfaları • sesler • kapaklar]
    end
    subgraph External
        PAY[Ödeme: Stripe / Freedom Pay / Paybox + Apple IAP + Google Billing]
        TTS[TTS Servisi\nAWS Polly • Google TTS]
        AI[AI Servisleri (2. aşama)\nÖneri motoru • Okuma koçu]
        MAIL[E-posta/SMS]
    end
    M --> API
    W --> API
    A --> API
    API --> PG
    API --> RD
    API --> Q
    Q --> S3
    API --> PAY
    Q --> TTS
    API --> MAIL
    API --> AI
    CRON --> API
```

**API ilkeleri:** `/api/v1/*` sürümlü REST; OpenAPI dokümantasyonu; rate limiting; tüm yazma işlemlerinde idempotency; denetim logu (audit) her kritik aksiyonda.

---

## 8. Veri Modeli (Sıfırdan Temiz Şema)

Eski modelin hataları (düz metin şifre, string boolean/fiyat, serbest metin dil, sayfa görseli alanı olmayan kitap modeli) tekrarlanmayacak. Ana tablolar:

| Tablo | Amaç | Önemli alanlar |
|---|---|---|
| `users` | Tek kimlik tablosu (tüm roller) | `role` (enum), `password_hash` (argon2), `email/username`, `locale`, `status`, `last_login_at` |
| `profiles_teacher / profiles_deputy / profiles_parent` | Rol profilleri | `user_id` FK, isim, telefon |
| `schools` | Kurumlar | ad, ülke, logo, `languages[]`, abonelik, koltuk sayısı, aktiflik |
| `classes` | Sınıflar | `school_id`, `teacher_id`, ad, `grade`, `class_code`, `language_id`, `status` |
| `kids` | Çocuk profilleri | `parent_id`, `profile_name`, `avatar_id`, `wallpaper_id`, `pin_hash`, `level_id`, `coins_balance`, doğum yılı |
| `class_kid` | Sınıf-öğrenci kayıtları | `class_id`, `kid_id`, `joined_at`, `status` |
| `books` | Kitaplar | `title`, `slug`, `language_id`, `level_id`, `age_rating`, `author_id`, `publisher_id`, `year`, `description`, `cover_id`, `page_count`, `read_minutes`, `status` (draft/published/archived), `published_at` |
| `book_groups` | Aynı kitabın dil sürümleri | `group_key`; `books.group_id` |
| `book_pages` | Sayfalar | `book_id`, `position`, `image_id`, `text` (vurgu/TTS için), `audio_id?`, `audio_duration_ms` |
| `audio_tracks` | Ses dosyaları | dosya, süre, `kind` (anlatım/TTS/ebeveyn), dil, dalga formu verisi |
| `quizzes` | Quiz'ler | `book_id?`, `creator_id`, `title`, `passing_score`, `points`, `max_questions` (≤20) |
| `quiz_questions` | Sorular | `quiz_id`, `position`, `type` (mcq/tf), `text`, `points` |
| `quiz_choices` | Seçenekler | `question_id`, `text`, `is_correct`, `position` |
| `quiz_attempts` | Denemeler | `quiz_id`, `kid_id`, `score`, `answers` (JSON), başlangıç/bitiş |
| `reading_logs` | Okuma/dinleme kayıtları | `kid_id`, `book_id`, `mode` (read/listen), `page_from/to`, `started_at`, `finished_at`, `source` (app/web), `school_id?`, `class_id?` |
| `coins` + `coin_transactions` | Coin ekonomisi | bakiye; hareket (earn/spend, neden, referans) |
| `coin_settings` | Admin tanımlı kazanım kuralları | aksiyon (sayfa/kitap/quiz/streak), miktar |
| `avatars`, `wallpapers`, `inventory_items` | Mağaza | fiyat, aktiflik, kategori; `kid_items` (satın alınanlar) |
| `badges`, `badge_awards` | Rozetler | metric, hedef değer, ikon; kazanımlar |
| `assignments` | Ödevler | `class_id` veya `kid_id`, `book_id`, `quiz_required`, `due_at`, `assigned_by` |
| `messages`, `notifications` | İletişim | gönderici/alıcı (kullanıcı/sınıf/okul/herkes), okundu |
| `plans`, `subscriptions`, `payments`, `coupon_codes`, `freetrials` | Gelir | plan katmanı (bireysel/sınıf/okul), süre, otomatik yenileme, sağlayıcı referansları |
| `home_sections` | Ana sayfa bölümleri | tip (popüler/yeni/seviye), sıra, `books` M2M |
| `app_versions` | Sürüm kontrolü | platform, min/max sürüm, zorunlu güncelleme bayrağı |
| `audit_logs` | Denetim | kim, ne, ne zaman, eski/yeni değer |

**Dersler (eskiden):** şifreler asla düz metin olmaz; tip disiplini (boolean/decimal/enum); `language` serbest metin değil FK; kitap sayfaları ayrı tablo; quiz cevapları öğrenciye asla `is_correct` ile gitmez.

---

## 9. Modül Tasarımları (Detay)

### 9.1 Book Studio — Admin Kütüphanesi ve Kitap/Ses Yerleştirme ⭐

*Eski şikayetin doğrudan çözümü: karmaşık ve kullanışsız kitap/ses yükleme yerine tek akışlı sihirbaz.*

**"Yeni Kitap" sihirbazı (5 adım, kayıtlı taslak, kaldığın yerden devam):**

1. **Genel Bilgiler:** Başlık, dil (dropdown), seviye + yaş grubu, kategoriler/konular (çoklu seçim, hızlı ekleme), yazar/yayınevi/yıl, açıklama (çok dilli EN/RU/KY sekmeleri), kapak (sürükle-bırak + otomatik kırpma), aktif/pasif.
2. **Sayfalar:** ZIP veya çoklu görsel yükle → dosya adına göre otomatik sırala → ızgara görünümünde sürükle-bırak yeniden sırala → sayfa sil/ekle → her sayfaya **metin kutusu** (vurgu ve TTS için) → EPUB/PDF yükleme seçeneği (arka planda sayfa görsellerine dönüştürülür). Canlı önizleme: "mobilde nasıl görünüyor" paneli.
3. **Ses:** Sayfa bazında iki seçenek:
   - **Anlatım dosyası yükle:** MP3/M4A; yüklemede dalga formu + süre otomatik; sayfa sesi sayfaya bağlanır.
   - **TTS ile üret:** "Seslendir" düğmesi → 2. adımdaki metin AWS Polly/Google TTS ile seslendirilir → otomatik sayfaya bağlanır, düzenlenebilir.
   - Toplu işlemler: "tüm sayfaları seslendir", ses dosyalarını sayfalarla eşleştirme asistanı (isim eşleştirme), önizleme çalma.
   - **Kelime/cümle vurgu verisi:** TTS'ten gelen zaman damgaları (SSML marks) otomatik kaydedilir; manuel anlatımlar için düzeltme aracı (sesi dinleyip cümle vurgularını sürükleyerek hizala).
4. **Quiz (isteğe bağlı):** Soru ekle (çoktan seçmeli 4 şık / doğru-yanlış), doğru cevabı işaretle, puan, geçme notu, **max 20 soru** otomatik sınır. Önizleme modu.
5. **Yayınla:** Durum (taslak/yayında/arşiv), planlı yayın tarihi, seri ekleme, dil sürümlerini gruplama, "yayınla" sonrası mobil önizleme linki/QR.

**Kütüphane listesi:** Dil/seviye/durum/kategori filtreleri + arama; toplu arşivle/sil; sütun özelleştirme; sürüm geçmişi (kitap revizyonları). **Toplu içe aktarma:** CSV + ZIP şablonu ile 100 kitabı tek seferde yükleme.

### 9.2 Okuyucu Deneyimi ⭐ (Mobil + Öğrenci Web)

- **İki mod:** "Bana oku" (sesli, vurgulu) ve "Kendim okuyayım" (sessiz). Modlar arasında tek dokunuşla geçiş.
- **Sayfa çevirme:** Parmak/ok ile akıcı animasyon; çift sayfa (tablet yatay) desteği.
- **Senkron vurgu:** Sesli modda aktif kelime/cümle renkle vurgulanır (karaoke stili); vurgu verisi 9.1'de üretilir.
- **Ses kontrolleri:** Çalma hızı (0.5x-2x), ses seviyesi, uyku zamanlayıcısı.
- **Ebeveyn sesi:** Veli kaydı varsa "Annemin/Babamın sesi" rozetiyle seçilebilir.
- **Sözlük:** Kelimeye dokun → tanım/resim (seviyeye uygun), "kelime listeme ekle".
- **Görsel ayarlar:** Yazı boyutu, parlaklık, gece modu (göz yorgunluğu).
- **İlerleme:** Otomatik sayfa kaydı; kitap sonunda özet (okunan sayfalar, süre) + **quiz geçişi** → quiz sonucuna göre **coin + rozet animasyonu** (maskot tebrik eder).
- **Offline:** "İndir" düğmesi; indirilen kitaplar ağsız okunur; okuma kayıtları bağlantı gelince senkronlanır.
- **Performans hedefi:** Sayfa görselleri CDN'den WebP/AVIF, talep edilen sayfa + sonraki 2 sayfa ön yükleme (prefetch).

### 9.3 Öğrenci Alanı (PDF gereksinimleriyle birebir)

- **Anasayfa:** Son okunan kitap (kaldığın sayfadan devam), okunan/dinlenen/çözülen quiz sayıları (dokununca listeler), günlük seri (streak), Reading Room kartları.
- **Reading Room:** Seviyeye göre, konuya göre, popüler, yeni, önerilen video bölümü; arama (konu eşleşmesi — "exact title" değil; eski sitenin pazarladığı akıllı arama gerçekten çalışır).
- **Account:** Şifre, profil adı, avatar/karakter değiştirme (satın alınanlar), duvar kağıdı, iletişim bilgileri.
- **Mesajlar:** Sistem + admin/öğretmen mesajları; okundu durumu.
- **Mağaza:** Coin'lerle avatar/arka plan/karakter satın alma.

### 9.4 Veli Alanı

- Çocuk profilleri (çoklu), PIN koruması, profil fotoğrafı.
- Okuma takibi: süre, kitaplar, quiz sonuçları; haftalık özet bildirimi.
- **Ses kaydı:** Kitap seç → sayfa sayfa kendi sesiyle kaydet → çocuğun hesabına ekle.
- Süre sınırı (parental control), içerik yaş filtresi.
- Abonelik yönetimi.

### 9.5 Öğretmen Paneli (Web)

- **Anasayfa:** İstatistikler (okunan kitaplar, son okuyanlar, günlük aktivite: okuma/dinleme/sayfa/quiz), sınıf performansı, öğrenci sıralaması (puan).
- **Sınıf & öğrenciler:** Toplu/bireysel ekleme (CSV), şifre/kullanıcı adı düzenleme, **şifre kartı PDF çıktısı**, öğrenciye okuma seviyesi atama.
- **Ödevler:** Kitap + quiz atama (sınıf/birey), son tarih, teslim takibi.
- **Quiz yönetimi:** Kitap başına quiz oluşturma (max 20 soru, şıklı/D-Y).
- **Raporlama:** Bireysel/genel; günlük/haftalık/aylık/özel aralık; kriter: okunan kitap, seviye, dinleme, quiz. PDF/CSV indirme.
- **Mesajlar:** Öğrencilere toplu/bireysel mesaj; admin'den gelenler.

### 9.6 Kurum Paneli (Web)

- **Anasayfa:** Okul istatistikleri (sınıflara göre okunan kitap, dinleme, sayfa, quiz), sınıf performansı ve **sınıf sıralaması**.
- **Yönetim:** Sınıf ekleme, sınıflara dil/kategori atama, sınıflara öğretmen atama, personel (öğretmen) toplu/bireysel ekleme.
- **Yarışmalar:** "Bu ay hangi sınıf daha çok okudu?" modülü (Fêri'nin pazarladığı özelliğin çalışan hali).
- **Raporlama:** Sınıf raporları; okul geneli PDF.
- **Mesajlar:** Öğretmenlere toplu/bireysel mesaj.

### 9.7 Oyunlaştırma

- **Coin:** Sayfa/kitap/quiz/streak kazanımları — admin tanımlı (`coin_settings`); harcama: avatar, duvar kağıdı, karakter envanteri.
- **Rozetler:** Sayfa okuma kilometre taşları, quiz ustası, seri, seviye atlama, yarışma kazananı.
- **Liderlik tablosu:** Sınıf içi ve okul geneli (gizlilik ayarlı — veli iznine bağlı takma ad gösterimi).
- **Seri (streak):** Günlük okuma zinciri, kaybı önleyici "dondurma" (coin ile).

### 9.8 Ödeme ve Abonelik

- **Planlar:** Bireysel (aylık/yıllık), 1 sınıf (öğretmen), kurumsal (okul) — PDF'e uygun; serbest deneme (freetrial), davet/kupon kodları.
- **Kanallar:**
  - Web: Stripe (yurtdışı tüzel kişilik mümkünse; Stripe yönetilen ödemeler ~37 ülkede — [Unity IAP referansı](https://docs.unity.com/en-us/iap/payment-providers/availability)); Kırgızistan için **Freedom Pay** (Visa/Mastercard/**Elcard**, MBANK, Optima24 — [freedompay.kg](https://freedompay.kg/)) veya Paybox/O!Money ([entegrasyon rehberi](https://aunimeda.com/kg/blog/integraciya-platezhej-na-sajte-kyrgyzstan-mbank-elcart)).
  - Mobil: Apple In-App Purchase + Google Play Billing (dijital içerik kuralı gereği).
- **Admin Wallet:** Gelir, aktif abonelik, okul faturaları, iade yönetimi.

### 9.9 Mesajlaşma ve Bildirimler

- Roller arası: admin→kurum, admin→öğretmen, öğretmen→öğrenci (toplu/bireysel), kurum→öğretmen, sistem→herkes.
- Kanal: uygulama içi + push (FCM/APNs) + e-posta özetleri.

### 9.10 Raporlama Motoru

- Hazır şablonlar (sınıf/okul/kitap/yazar/konu) + filtreler + zaman aralıkları; büyük veriler için zamanlanmış (async) raporlar; CSV/PDF dışa aktarma.

---

## 10. Güvenlik ve Çocuk Gizliliği Tasarımı (Sıfırdan Doğru)

| Konu | Tasarım |
|---|---|
| Kimlik doğrulama | Argon2 hash, Sanctum bearer/JWT, oturum sonlandırma, 2FA (admin), başarısız deneme kilidi |
| Yetkilendirme | Rol + sahiplik politikaları (öğretmen yalnız kendi sınıfı; veli yalnız kendi çocuğu); API seviyesinde zorlama |
| Çocuk verisi | Veri minimizasyonu (doğum yılı, tam doğum tarihi değil); ebeveyn onayı akışı; silme/ihraç araçları (COPPA/GDPR); 13-18 arası vs 13-altı ayrımı |
| İçerik koruması | Kitap sayfaları/ sesler imzalı CDN URL'leriyle yalnız yetkili oturuma |
| API | Rate limiting, idempotency, CORS beyaz liste, OpenAPI, audit log |
| Gizlilik dokümanları | li-nooks.com/privacy + /terms yayında; mağaza beyanları gerçek veri akışıyla uyumlu ("Data Not Collected" değil, doğru beyan) |
| Altyapı | Ağ segmentasyonu, yedekleme (günlük + PITR), staging/prod ayrımı, sızıntı izleme, S3 bucket public erişim kapalı |

---

## 11. İçerik Stratejisi (7 → 300+ Kitap)

1. **Hedef kademe:** İlk 6 ay 100 kitap (KY/RU/EN karışımı), 18 ay içinde 300+.
2. **Tedarik:** Kamu malı (folklor, masallar — ör. Repka, Kırgız masalları), yerel yayınevi lisansları, özgün üretim, devlet programı iş birliği (60 bin Kırgızca kitap + 2.344 kurum genişlemesi — [MIR24](https://kg.mir24.tv/news/16690176/novye-cifrovye-proekty-dlya-izucheniya-kyrgyzskogo-yazyka-zapustyat-v-kyrgyzstane)).
3. **Seviyelendirme:** L1-L12 seviye çerçevesi; her kitaba seviye + yaş + kelime sayısı; müfredat danışmanı (yerel öğretmen ağı).
4. **Üretim hattı:** Kapak tasarımı → sayfa düzeni → metin → anlatım (insan sesi; yetişemezse TTS başlangıç + sonradan değiştirme) → quiz → yayın. Kitap başına hedef maliyet $50-300.
5. **Ses:** Kitap başına EN/RU/KY anlatım; TTS altyapısı (Polly/Google) anında yayın sağlar, kalite katmanı insan sesiyle yükseltilir.

---

## 12. Yol Haritası

### Faz 0 — Temeller (2-3 hafta)
Repo/docker, staging-prod, CI/CD, Laravel kurulumu, kullanıcı/rol/izin çekirdeği, tasarım sistemi (marka + maskot bileşenleri), ana site şablonunun Next.js'e taşınması.
**Çıktı:** Geliştirme ortamı + giriş yapılabilen boş iskelet.

### Faz 1 — İçerik Çekirdeği: Book Studio (4-6 hafta)
Veri modeli, kütüphane listesi, 5 adımlı kitap sihirbazı (sayfa + ses + TTS + quiz), toplu içe aktarma, CDN/imzalı URL'ler, araçlar (dil/seviye/yazar/kategori).
**Çıktı:** İçerik ekibi ilk 30-50 kitabı yüklemeye başlayabilir. *(Eski 7 kitap bu akışta yeniden yüklenir.)*

### Faz 2 — Öğrenci Uygulaması + Okuyucu (6-8 hafta)
Flutter uygulaması (iOS/Android): giriş, anasayfa, Reading Room, **okuyucu** (vurgulu sesli, offline, sözlük), quiz, coin/rozet temel akışı. Öğrenci web bölümü (Next.js) aynı API ile.
**Çıktı:** **MVP** — çocuk kitap okuyup quiz çözüp ödül kazanabiliyor.

### Faz 3 — Veli (3-4 hafta)
Profiller, PIN, ses kaydı, takip, süre sınırı, abonelik görünümü.

### Faz 4 — Öğretmen Paneli (4-6 hafta)
Sınıf/öğrenci yönetimi, şifre kartları, ödev, quiz yönetimi, raporlar, mesajlar, sıralama.

### Faz 5 — Kurum Paneli (3-4 hafta)
Okul istatistikleri, sınıf/öğretmen/dil yönetimi, yarışmalar, raporlar, mesajlar.

### Faz 6 — Oyunlaştırma Derinliği (3-4 hafta)
Mağaza (avatar/duvar kağıdı/karakter), rozet genişletme, liderlik, streak.

### Faz 7 — Ödeme & Abonelik (4-6 hafta)
Planlar, web ödeme (Stripe/Freedom Pay), mobil IAP, kuponlar, freetrial, admin Wallet, okul sözleşme/fatura akışı.

### Faz 8 — Ölçekleme & AI (sürekli)
İçerik 300+, video bölümü, AI öneriler, AI okuma koçu (Ello modeli), devlet iş birlikleri, sertifikasyonlar.

**MVP noktası:** Faz 0-3 (~4-5 ay). **Tam PDF paritesi:** Faz 0-7 (~8-10 ay).

### Eski Sistemden Geçiş Planı
1. Yeni sistem dev/staging'de paralel geliştirilir; eski site hizmet vermeye devam eder.
2. Veri taşıma: veliler/öğretmenler/kurum davet mailiyle yeni sisteme alınır (şifre sıfırlamalı — eski şifreler güvensiz olduğu için taşınmaz); çocuk profilleri ve 644 okuma kaydı `reading_logs`'a aktarılır (istatistik sürekliliği); 7 kitap Book Studio'da yeniden paketlenir.
3. Mağazalar: mevcut uygulama sürümü geçiş döneminde "yeni sürüme güncelleyin" akışıyla; yeni uygulama aynı paket adlarıyla yayınlanır.
4. Eski sunucular kesimden (cutover) 30 gün sonra kapatılır.

---

## 13. Başarı Metrikleri (KPI)

| Alan | Metrik | 12 aylık hedef |
|---|---|---|
| Büyüme | Aktif okul / sınıf / MAU | 50 okul · 500 sınıf · 20.000 MAU |
| Etkileşim | Günlük okuma süresi; kitap/çocuk/ay | 15 dk/gün · 8 kitap/ay |
| Öğrenme | Quiz tamamlama ≥%60; ortalama quiz skoru | ≥%60 · ≥%70 |
| Tutma | D7/D30; okul yenileme | %25 · %80 |
| Teknik | Crash-free; kitap açılışı; sayfa geçişi | %99,5 · <2 sn · <100 ms |
| Gelir | Ödeyen abone; kurumsal sözleşme | 5.000 bireysel · 20 kurum |

---

## 14. Ekip, Maliyet ve Altyapı Tahmini (kaba)

| Kalem | Tahmin |
|---|---|
| Faz 0-3 (MVP) | 1 backend + 1-2 mobil + 1 frontend/tasarım; ~4-5 ay (~$30-50K bölgesel ücretlerle) |
| Faz 4-7 (tam kapsam) | +3-5 ay (~$30-50K daha) |
| İçerik (100→300 kitap) | $50-300/kitap → ~$15-60K (devlet iş birliğiyle düşer) |
| Altyapı | ~$150-400/ay (sunucu+DB+Redis+S3+CDN+Sentry/PostHog) |
| Toplam ilk yıl (kaba) | **~$80-160K** (ekip ücretlerine göre değişir) |

**Asgari ekip:** 1 backend (Laravel), 1-2 mobil (Flutter), 1 frontend (Next.js) veya bunları kapsayan 2 tam-yığın geliştirici + 1 tasarımcı (yarı zamanlı) + içerik operasyon sorumlusu + yerel dil editörleri.

---

## 15. Riskler ve Önlemler

| Risk | Önlem |
|---|---|
| İçerik darboğazı (7→300) | Faz 1'i içerik ekibinin paralel çalışmasıyla başlat; TTS ile hızlı yayın; devlet/yayınevi iş birlikleri |
| Ödeme: Stripe KG'de yok | Freedom Pay/Paybox (web) + IAP (mobil) ile başla; yurtdışı tüzel kişilik opsiyonunu değerlendir |
| Mağaza IAP zorunlulukları | Dijital içerik aboneliğini IAP üzerinden; web fiyatını eşitle; kod bazlı kurumsal satış |
| Ekip kapasitesi | MVP kapsamını sıkı tut (MoSCoW); Filament admin ile zaman kazan |
| Veri taşıma kaybı | Paralel çalışma + test taşımaları + eski yedekler |
| Çocuk verisi regülasyonu | Veri minimizasyonu + ebeveyn onayı + yerel avukat danışmanlığı |
| Kırgızca içerik kalitesi | Yerel editör/öğretmen danışma kurulu |
| Marka devamlılığı | Tasarım sistemi: mevcut site varlıkları tek kaynak olarak kullanılır (maskot kütüphanesi) |

---

## 16. Ekler

### A. Özellik Önceliklendirmesi (MoSCoW — MVP için)

**Must:** Book Studio (kitap+sayfa+ses+quiz), okuyucu (sesli+vurgu+offline), öğrenci girişi (mobil+web), veli profilleri + PIN, coin kazanımı, temel öğretmen sınıf yönetimi + ödev, güvenlik katmanı, CDN/imzalı URL, ~50 kitap.

**Should:** Veli ses kaydı, quiz yönetimi (öğretmen), raporlama, mesajlaşma, mağaza (avatar/arka plan), streak/liderlik, freetrial + kupon, kurum paneli temeli.

**Could:** Video bölümü, seriler, yarışmalar, AI öneriler, çift sayfa tablet modu.

**Won't (ilk sürümde):** AI okuma koçu, AR kitaplar, canlı ders.

### B. Kaynakça (seçili)

**Proje ve eski sistem:** li-nooks.com · feri.li-nooks.com (Directus 11.4 — inceleme, salt okunur) · [App Store — Fêri](https://apps.apple.com/us/app/f%C3%AAri-stories-reading/id6446984874) · [Google Play](https://play.google.com/store/apps/details?id=com.ferikids.app) · [ferikids.app](https://www.ferikids.app/en)

**Teknoloji:** [Laravel 13 sürüm notları](https://laravel.com/framework/docs/13.x/releases) · [Filament v4 stable](https://laravel-news.com/filament-v4-is-stable) · [Filament v4.1](https://laravel-news.com/index.php/filament-v41-is-here) · [Unity IAP sağlayıcı referansı (Stripe ülkeleri)](https://docs.unity.com/en-us/iap/payment-providers/availability) · [Freedom Pay KG](https://freedompay.kg/) · [KG ödeme entegrasyon rehberi](https://aunimeda.com/kg/blog/integraciya-platezhej-na-sajte-kyrgyzstan-mbank-elcart)

**Rakipler:** [Epic!](https://www.getepic.com/in/schoolplus) · [Raz-Kids](https://www.raz-kids.com/) · [Reading Eggs](https://apps.apple.com/hk/app/reading-eggs-learn-to-read/id726696040) · [Readmio](https://apps.apple.com/us/app/readmio-read-aloud-books/id1473021827) · [Vooks](https://info.vooks.com/vooks-faq) · [Ello](https://apps.apple.com/us/app/ello-reading-math-tutor/id6739630070) · [Khan Academy Kids](https://apps.apple.com/tm/app/khan-academy-kids/id1378467217) · [Свет "Почитай мне"](https://xn--80aacacvtbthqmh0dxl.xn--p1ai/news/pochitaj-mne-ozvuchivajte-lyubimoe-proizvedenie-iz-kollekcii-prilozheniya-svet-i-delites-s-blizkimi/)

**Pazar:** [UTW çocuk okuma pazarı 2026](https://www.utw.net.cn/2191/view-474350-1.html) · [Market Intelo gamified literacy](https://marketintelo.com/report/gamified-kids-literacy-apps-with-science-of-reading-market) · [LP Reading Rewards](https://www.lpinformationdata.com/reports/2026033/reading-rewards-app#1) · [24.kg](https://24.kg/article/multiki-shou-i-prilozheniya-na-kyrgyzskij-yazyk-vydelyat-eshe-222-milliona) · [Gazeta.kg](https://gazeta.kg/policy/228957-multiki-shou-i-prilozhenija-na-kyrgyzskij-jazyk-vydeljat-eshe-222-milliona.html) · [MIR24](https://kg.mir24.tv/news/16690176/novye-cifrovye-proekty-dlya-izucheniya-kyrgyzskogo-yazyka-zapustyat-v-kyrgyzstane)

---

*Bu doküman, eski sistem denetimi, rakip analizi ve güncel pazar verilerine dayanır. Uygulamaya başlamadan önce doğrulanması gerekenler: mobil ekibin Flutter deneyimi, ödeme sağlayıcı seçimi ve içerik tedarik sözleşmeleri.*
