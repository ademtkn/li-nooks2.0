# 15 — GROK: Hafta 2 Promptu (Book Studio — Adım 1-2 + Kütüphane)

Grok'a VS Code'da ikinci mesaj olarak yapıştırın.

```
Hafta 1 admin shell'in birleştirildi (main'de). Şimdi HAFTA 2 görevin: Book Studio'nun
ilk iki adımını GERÇEK formlar halinde yap + kütüphane listesini tamamla.

ÇALIŞMA DİZİNİ: /Users/ademtknmac/Desktop/WEBSITES/Li-Nooks
SAHİPLİĞİN DEĞİŞMEDİ: YALNIZCA apps/admin. apps/api (Codex), apps/web+packages/ui (Codex),
apps/mobile+packages/contracts (lead) — yasak. contracts yalnızca import.

ÖNCE TAZELE: apps/admin/README.md (ekran haritası), packages/contracts/src/books.ts
(BookUpsertRequest, BookDetail, BookSummary alanları), docs/12 (varlıklar: avatarlar),
docs/13 (sana yazılan EK TALİMAT), docs/05 (git kuralları), docs/02 "Admin ve sistem" bölümü.
API HENÜZ YOK: src/mocks/ ile çalış (mevcut mocks/api.ts + fixtures.ts'i genişlet).

HAFTA 2 GÖREVLERİN (sırayla):

1. KÜTÜPHANE LİSTESİ (/books) — tam çalışır hale getir:
   - Filtreler: dil (dropdown: KY/RU/EN), seviye (L1-L12), durum (draft/published/archived),
     kategori — arama kutusu (başlık/yazar)
   - Tablo: kapak küçük resmi, başlık, dil/seviye çipleri, sayfa sayısı, durum, güncelleme
     tarihi; satır aksiyonları: düzenle / yayınla / arşivle / sil (onay diyaloğu ile)
   - Toplu işlem: çoklu seçim → toplu arşivle/sil
   - Tümü mock veriyle; filtre/arama istemcide çalışır

2. BOOK STUDIO — ADIM 1 (Genel Bilgiler) — /books/new:
   - Başlık; dil (dropdown); seviye + yaş grubu; kategoriler/konular (çoklu seçim, hızlı ekleme);
     yazar/yayınevi/yıl; açıklama (KY/RU/EN sekmeli alanlar); kapak yükleme (signed-dropzone
     bileşenin var — kullan, önizleme + otomatik kırpma notu); aktif/pasif anahtarı
   - Doğrulama: Zod BookUpsertRequest alanlarıyla (hatalar alan altında, kırmızı)

3. BOOK STUDIO — ADIM 2 (Sayfalar) — kullanışlılık KRİTİK:
   - ZIP veya çoklu görsel seçimi → listede görünme → dosya adına göre otomatik sıralama
   - Izgara görünümünde SÜRÜKLE-BIRAK yeniden sıralama (yerel sürükleme; kütüphane ekleme
     istersen ama şart değil)
   - Sayfa sil/ekle; her sayfa için "metin" kutusu (TTS/vurgu için — adım 3'te kullanılacak)
   - Sağda canlı önizleme paneli: "mobilde nasıl görünüyor" (telefon çerçevesi)
   - EPUB/PDF yükleme düğmesi iskeleti (gerçek dönüşüm Hafta 3+ — şimdilik not)

4. ADIMLAR ARASI GEÇİŞ: 5 adımlık sihirbazın 1-2'si gerçek, 3-4-5'i kilitli ama tıklanabilir
   ("Hafta 3'te geliyor" etiketi). TASLAK KAYDI: adım değiştirmede otomatik kayıt (localStorage
   üzerinden mock) + "Taslak olarak kaydet" butonu.

5. STORE İTEM YÖNETİMİ (tools altına ekle — /tools/store-items iskeleti):
   assets/avatars/free (3) ve assets/avatars/paid (13) listesini göster; ürün tipi avatar,
   ücretsiz/ücretli bayrağı, fiyat (coin) alanı — mock (docs/12).

KURALLAR DEĞİŞMEDİ: shadcn/ui + packages/ui token'ları; profesyonel arayüz (maskot yalnızca
hafif dokunuş); tip denetimi yeşil kalsın (pnpm --filter @linooks/admin typecheck);
commit: ai/grok/<iş> + Conventional Commits + her gün push + PR.

BİTTİ TANIMI (Hafta 2): /books listesi filtre/arama/toplu işlemle çalışıyor; Book Studio
adım 1-2 gerçek form + sürükle-bırak sıralama + taslak kaydı; typecheck yeşil; PR açık.
```
