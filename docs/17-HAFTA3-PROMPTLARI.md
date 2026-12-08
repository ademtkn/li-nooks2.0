# 17 — Hafta 3 Promptları (Codex ×2, Grok, DeepSeek)

## A) CODEX — API (apps/api)

```
Hafta 2 web işlerin birleştirildi (main, sözleşme 0.3.0). Şimdi API HAFTA 2-3 görevlerin:

SAHİPLİĞİN: apps/api + apps/web + packages/ui. Diğer dizinler yasak; contracts yalnızca import.
BRANCH: ai/codex/<iş> (api) · ai/codex-web/<iş> (web). git add -A YASAK — yalnızca kendi dizinin.

API HAFTA 2-3 GÖREVLERİN (sırayla):
1. books/pages uçları (docs/02 "Kitaplar ve keşif" bölümü):
   - GET /books (BookListQuery filtreleri: language, level, categoryId, q, section, sayfalama)
   - GET /books/{id} → BookDetail · GET /books/{id}/pages → BookPage[] (imzalı/kısa ömürlü URL'ler)
   - GET /categories · GET /levels · GET /home · GET /search · GET /videos · GET /words/{word}
   - Admin: POST/PATCH /admin/books (BookUpsertRequest), POST /admin/books/{id}/pages (multipart),
     POST /admin/books/{id}/pages/tts (kuyruk), POST /admin/books/{id}/publish, revisions
2. Reading modülü: POST /logs/open, PATCH /logs/{id}/progress, POST /logs/{id}/complete
   (ödül hesabı: coin kazancı kuyruğa), GET /kids/{kidId}/logs + /stats
3. kids modülü: GET/POST/PATCH /kids, veli ilişki doğrulaması (X-Kid-Id + parent token)
4. Drizzle migration'ları: books, book_pages, reading_logs, kids… (docs/03 şemasına birebir)
5. Testler: her yeni uç için spec (auth'taki kalıpta); tohum script'ine birkaç kitap + sayfa ekle

KURALLAR: Zod doğrulama @linooks/contracts'tan; ApiError formatı; imzalı URL dışında public medya yok;
coin işlemleri transaction; audit log; her gün push + PR. Kalite kapısı: pnpm --filter @linooks/api
typecheck + test yeşil kalmalı.

BİTTİ TANIMI: /books listesi + /books/{id}/pages curl ile çalışıyor; web mocks'larının yerini
gerçek uçlar alabilir durumda; testler yeşil; PR açık.
```

## B) CODEX — Web (apps/web + packages/ui)

```
API uçların yanında WEB HAFTA 3 görevlerin (aynı sahiplik):

1. ÇOCUK QUIZ EKRANLARI (docs/02 quiz bölümü, mobil şartname Q-01..Q-03 ile uyumlu):
   - /kid/quiz/[id]: giriş kartı (soru sayısı, puan) → soru ekranı (ilerleme noktaları, 4 şık
     veya doğru/yanlış; renk+ikon geri bildirim) → sonuç ekranı (skor, yıldız, kazanılan coin,
     rozet animasyonu yeri)
   - Okuyucu sonundan "Quiz'e Geç" akışı (mock: quiz varsa)
2. Okuyucu iyileştirmesi: klavye ok tuşları zaten var — mobilde dokunma bölgeleri (sol/sağ %30)
   ve alt kontrol çubuğu görünürlüğü ekle (mobil şartname S-15)
3. Öğrenci web anasayfa rafları tıklanabilir → /kid/book/[id] → okuyucu (WEB-01 kapanışını doğrula)
4. Testler: quiz akışı mock testi + mevcut 16 testi koru

BİTTİ TANIMI: /kid/quiz/[id] uçtan uca mock ile çalışıyor; typecheck + test yeşil; PR açık.
```

## C) GROK — Admin (apps/admin)

```
Hafta 2 işin birleştirildi (main'de — lead 3 eksik mock yardımcısını tamamladı:
signUpload, storeCatalog, librarySeed, nowOffset; main'i çek). Şimdi HAFTA 3:

SAHİPLİĞİN: YALNIZCA apps/admin. git add -A YASAK. Önce: git checkout main && git pull yoksa
lead'e sor — main güncel. Branch: ai/grok/<iş>.

HAFTA 3 GÖREVLERİN (sırayla):
1. BOOK STUDIO — ADIM 3 (Ses):
   - Sayfa kartlarında ses alanı: MP3/M4A yükleme (signed-dropzone ile mock bilet), dalga formu
     yer tutucusu + süre etiketi, çal/önizleme (tarayıcı <audio>)
   - "TTS ile üret" düğmesi: sayfanın metin kutusundan mock "seslendirme" üret (gecikme + durum:
     kuyrukta → hazır); not: gerçek TTS API'ye Hafta 7'de bağlanacak
   - Toplu işlem: "tüm sayfaları seslendir" + dosya adı eşleştirmeyle toplu ses yükleme
2. BOOK STUDIO — ADIM 4 (Quiz builder):
   - Soru ekle (çoktan seçmeli 4 şık / doğru-yanlış), doğru cevabı işaretle, puan, geçme notu
   - MAX 20 SORU zorlaması (uyarı + blok)
   - QuizUpsertRequest Zod doğrulaması (packages/contracts)
   - Önizleme: soruları öğrenci gözünden gösterme modu
3. ADIM 5 (Yayınla): durum seçici (taslak/yayında/arşiv), planlı yayın tarihi (mock), özet
   kontrol listesi → "Yayınla" (mock, localStorage'a kaydet)

KURALLAR: shadcn/ui + packages/ui token'ları; typecheck yeşil; ai/grok/<iş> branch; her gün push;
commit mesajı İngilizce Conventional Commits.

BİTTİ TANIMI: sihirbaz 5 adımın tamamı mock ile uçtan uca kullanılabilir (kitap taslağı →
sayfalar → ses → quiz → yayınla); typecheck yeşil; PR açık.
```

## D) DEEPSEEK (lead) — Mobil H3 (kendi görevim)

Quiz akışı (Q-01..Q-03) + coin/rozet animasyonu + ebeveyn kapısı başlangıcı.
