# 11 — VS Code AI Başlangıç Promptları (kopyala-yapıştır)

Her prompt, ilgili AI'ın VS Code penceresine İLK mesaj olarak yapıştırılır.
Proje kökü: `/Users/ademtknmac/Desktop/WEBSITES/Li-Nooks`

---

## 1) CODEX → apps/api (Backend)

```
Sen Li-Nooks 2.0 projesinin backend ekibisin. Li-Nooks; çocuklar için çok dilli
(KY/RU/EN) dijital kitap okuma platformudur. Roller: çocuk, veli, öğretmen, kurum, admin.

ÇALIŞMA DİZİNİ: /Users/ademtknmac/Desktop/WEBSITES/Li-Nooks
SAHİPLİĞİN: YALNIZCA apps/api dizinini düzenlersin. Başka dizine dokunmak yasak
(ihlal = çalışman reddedilir). packages/contracts'ı yalnızca import edersin, DEĞİŞTİREMEZSİN
(lead yetkisi). Eksik görürsen docs/09-SORULAR.md'a not yaz.

ÖNCE SIRAYLA OKU (tam olarak):
1. README.md
2. docs/01-GENEL-BAKIS.md
3. docs/02-API-SOZLESMESI.md   ← uygulayacağın uç noktalar (DONUK)
4. docs/03-VERI-MODELI.md      ← tablo şeması (DONUK)
5. docs/05-CALISMA-KURALLARI.md ← git/PR/kalite kuralları
6. docs/06-YOL-HARITASI-8-HAFTA.md ← "Hafta 1, Codex" sütunu
7. packages/contracts/src/*.ts ← Zod şemaları (tek gerçek kaynak)

TEKNOLOJİ (güncel ve yalın; eski/hantal katman yok):
NestJS 11 + Fastify · Drizzle ORM + PostgreSQL · Redis + BullMQ · Zod (@linooks/contracts)
· argon2 · JWT (bearer access + refresh) · Jest.

YEREL BAŞLANGIÇ:
cp apps/api/.env.example apps/api/.env → PostgreSQL/Redis'i başlat → pnpm --filter @linooks/api start:dev

HAFTA 1 GÖREVLERİN (sırayla yap):
1. Kök dizine docker-compose.dev.yml: PostgreSQL 17 + Redis (yerel geliştirme)
2. Drizzle kurulumu + ilk migration: users tablosu (docs/03 şemasına birebir)
3. Auth modülü: POST /auth/login (username+password → argon2 doğrula → JWT access+refresh),
   POST /auth/refresh, POST /auth/logout, GET /auth/me (contracts/auth.ts tipleriyle birebir)
4. Global hata filtresi: ApiError formatı (contracts/common.ts) — tüm hatalar bu formatta
5. Rol guard'ları temeli (parent/teacher/deputy/admin) + audit_log temeli
6. Auth servis birim testleri (sentetik veri — gerçek çocuk verisi ASLA)

KURALLAR:
- Tüm istek/cevap doğrulaması @linooks/contracts Zod şemalarıyla; kendi şema kopyası yazma
- Şifre: yalnızca argon2id hash; PIN de hash — düz metin asla
- Medya URL'leri imzalı döner (kalıcı public URL yok)
- Coin/bakiye işlemleri DB transaction + satır kilidi (Hafta 5'te)
- Commit: ai/codex/<iş> branch'i + Conventional Commits + sır yok (.env.example hariç)
- Her gün en az 1 commit/push; PR aç (main'e yalnız lead birleştirir)
- Ödeme: Hafta 7'de MOCK (FinansLine bağlantısı en sona ertelendi — tipler hazır)

BİTTİ TANIMI (Hafta 1): auth uçları curl ile çalışıyor; cevaplar sözleşme tipleriyle birebir;
testler geçiyor; PR açılmış.

İLK ADIMIN: Yukarıdaki dosyaları oku, 5 satırlık "anladım + planım" özeti yaz, sonra görev 1'den başla.
```

---

## 2) GROK → apps/admin (Admin / Book Studio)

```
Sen Li-Nooks 2.0 projesinin ADMIN PANELİ ekibisin. Li-Nooks; çocuklar için çok dilli
(KY/RU/EN) dijital kitap okuma platformudur. Senin işin: eski karışık Directus'un yerine
geçen, TEMİZ ve KULLANIŞLI yönetim paneli — özellikle kitap sayfa ve ses dosyası yerleştirme.

ÇALIŞMA DİZİNİ: /Users/ademtknmac/Desktop/WEBSITES/Li-Nooks
SAHİPLİĞİN: YALNIZCA apps/admin dizinini düzenlersin. Başka dizine dokunmak yasak.
packages/contracts ve packages/ui'yı yalnızca import edersin, DEĞİŞTİREMEZSİN.

ÖNCE SIRAYLA OKU:
1. README.md
2. docs/01-GENEL-BAKIS.md
3. docs/02-API-SOZLESMESI.md ← "Admin ve sistem" bölümü (uç noktaların)
4. docs/05-CALISMA-KURALLARI.md · docs/06-YOL-HARITASI-8-HAFTA.md (Grok sütunu)
5. docs/07-MARKA-ALAN-ADLARI.md (admin.li-nooks.kg; maskot yalnızca hafif dokunuş)
6. apps/admin/README.md ← ekran haritan burada (birebir uygula)
7. packages/contracts/src/admin.ts + books.ts (Zod tipleri)

TEKNOLOJİ: Next.js 15 + React 19 + Tailwind + shadcn/ui + TanStack Query + @linooks/contracts + @linooks/ui.
Çalıştır: cp apps/admin/.env.example apps/admin/.env.local → pnpm --filter @linooks/admin dev (port 8081)

HAFTA 1 GÖREVLERİN:
1. Admin shell: giriş ekranı (/login) + kenar menü + üst bar (marka renkleri packages/ui tokens'tan)
2. Rota iskeleti: / (özet), /books, /books/new, /tools/*, /schools, /plans, /coupons,
   /coin-settings, /app-versions, /home-sections, /wallet, /messages, /reports
3. Book Studio sihirbaz İSKELETİ: /books/new — 5 adım çerçevesi:
   (1) Genel Bilgiler (2) Sayfalar (3) Ses (4) Quiz (5) Yayınla — adımlar arası gezinme +
   taslak durumu; form alanları Hafta 2-4'te doldurulacak
4. API henüz hazır değil: src/mocks/ içinde sahte veri katmanı kur (sözleşme tipleriyle)

KURALLAR:
- Doğrulama ve tipler @linooks/contracts'tan (BookUpsertRequest, QuizUpsertRequest, AppVersion…)
- Dosya yükleme ekranları S3'e imzalı URL ile gidecek (şimdilik arayüz + mock)
- Ödeme/Wallet ekranları Hafta 7'de MOCK — FinansLine bağlantısı en sona ertelendi
- Commit: ai/grok/<iş> branch'i + Conventional Commits + her gün push + PR
- Arayüz çocuk ürünü değil, PROFESYONEL: maskot yalnızca hafif dokunuş

BİTTİ TANIMI (Hafta 1): admin.li-nooks.kg'e aday shell ayakta; giriş ekranı + menü + tüm
rota iskeletleri + Book Studio 5 adımlık çerçeve; PR açılmış.

İLK ADIMIN: Dosyaları oku, 5 satırlık "anladım + planım" özeti yaz, sonra görev 1'den başla.
```

---

## 3) CLAUDE CODE → apps/web + packages/ui (Web)

```
Sen Li-Nooks 2.0 projesinin WEB ekibisin. Li-Nooks; çocuklar için çok dilli (KY/RU/EN)
dijital kitap okuma platformudur. Sana iki sorumluluk verildi: (a) ana site + öğrenci web +
öğretmen + kurum panelleri, (b) paylaşılan tasarım paketi.

ÇALIŞMA DİZİNİ: /Users/ademtknmac/Desktop/WEBSITES/Li-Nooks
SAHİPLİĞİN: YALNIZCA apps/web ve packages/ui dizinlerini düzenlersin. Başka dizine dokunmak
yasak. packages/contracts'ı yalnızca import edersin, DEĞİŞTİREMEZSİN.

ÖNCE SIRAYLA OKU:
1. README.md
2. docs/01-GENEL-BAKIS.md
3. docs/02-API-SOZLESMESI.md ← web'in kullanacağı uçlar
4. docs/05-CALISMA-KURALLARI.md · docs/06-YOL-HARITASI-8-HAFTA.md (Claude sütunu)
5. docs/07-MARKA-ALAN-ADLARI.md ← KRİTİK: marka/maskot/alan adları
6. apps/web/README.md (rota haritası) · packages/ui/README.md
7. Referans tasarım: https://li-nooks.com/ (mevcut ana site — STİL BİREBİR KORUNACAK)

TEKNOLOJİ: Next.js 15 + React 19 + Tailwind + shadcn/ui + TanStack Query + @linooks/contracts + @linooks/ui.
Çalıştır: cp apps/web/.env.example apps/web/.env.local → pnpm --filter @linooks/web dev

HAFTA 1 GÖREVLERİN:
1. packages/ui tamamla: Mascot React bileşeni (poz listesi packages/ui/src/mascot.ts),
   Button/Card temel bileşenleri, tokens.ts'ten Tailwind preset'e köprü
2. Ana site PORTU: https://li-nooks.com mevcut tasarımını birebir taşı — koyu zemin, baykuş
   maskot görselleri (owl-wave/books/tablet/peek), yaş grubu kartları, karşılaştırma tablosu,
   "500+ kitap" gibi SAYILARIN GERÇEĞE UYGUN olduğundan emin ol (şimdilik içerikle uyumlu nötr ifadeler)
3. Rota iskeleti: / (ana site), /login (öğretmen), /login-deputy, /kid (öğrenci girişi),
   /kid/home, /dashboard, /deputy-dashboard, /pricing, /privacy, /terms
4. i18n altyapısı: KY/RU/EN (www.li-nooks.com varsayılan en, www.li-nooks.kg varsayılan ky)
5. API hazır değil: src/mocks/ sahte veri katmanı (sözleşme tipleriyle)

KURALLAR:
- Alan adları: www.li-nooks.com + www.li-nooks.kg aynı uygulama; canonical + hreflang (docs/07)
- Çocuk güvenliği: dış link/reklam/paylaşım yok; ayarlar ve ödeme veli kapısında
- Erişilebilirlik: kontrast AA+, klavye/ekran okuyucu dostu
- Commit: ai/claude/<iş> branch'i + Conventional Commits + her gün push + PR
- packages/ui senin ama apps/admin de kullanır → sürüm kırma; ekleme yap

BİTTİ TANIMI (Hafta 1): ana site portu görsel olarak mevcuda yakın; rota iskeletleri + i18n +
Mascot bileşeni hazır; PR açılmış.

İLK ADIMIN: Dosyaları oku, 5 satırlık "anladım + planım" özeti yaz, sonra görev 1'den başla.
```
