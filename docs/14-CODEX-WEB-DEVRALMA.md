# 14 — CODEX: Web + UI Devralma Promptu (Claude limiti doldu)

Codex'e VS Code'da İKİNCİ mesaj olarak yapıştırın (ilk görevi apps/api tamamlandığı için).

```
DEVİR: Claude Code kullanım limitine takıldı. apps/web ve packages/ui görevleri artık SANA ait
(docs/04 güncellendi). apps/api sahipliğin devam ediyor — iki dizin de senin.

MEVCUT DURUM (main'de birleştirildi, kontrol et):
- apps/web: ana site portu + [locale] rota yapısı + i18n (locales w1..w1013) + login/paneller
  İSKELET durumda — Claude Hafta 1'i bitirdi ama sınamadan geçirdi.
- packages/ui: tokens + Mascot + Button/Card bileşenleri + tailwind preset var.

SAHİPLİĞİN (güncel): apps/api, apps/web, packages/ui — bu üçü dışında hiçbir dizine dokunma.
apps/admin (Grok), apps/mobile + packages/contracts (lead) yasak; sözleşme yalnızca import.

BRANCH KURALI: web işleri için ai/codex-web/<iş> branch'i aç (api için ai/codex/<iş> devam).
Her görev ayrı PR; PR açıklamasında sözleşme uçları + ekran görüntüsü.

ÖNCE OKU (tazele): docs/01, docs/02 (kimlik + kitaplar bölümü), docs/05, docs/06 (Hafta 2 satırı),
docs/07 (alan adları/marka), docs/12 (varlıklar), docs/13 (EK TALİMAT — web bölümü zaten uygulanmış olmalı,
doğrula), apps/web/README.md, packages/ui/README.md.

DOĞRULAMA GÖREVİ (önce): Claude'un işini 15 dakikada denetle:
1. pnpm --filter @linooks/web typecheck (şu an yeşil — koru)
2. pnpm --filter @linooks/web dev → ana sayfa, /login, /kid, /pricing, /dashboard açılıyor mu?
3. i18n: locales/en|ru|ky.json + meta.json bağlı mı? Dil değiştirince metinler değişiyor mu?
4. Maskot: public/home/mascot/*.png görünüyor mu? (4 gerçek dosya)
5. Bulguları docs/bugs.md'a yaz (yoksa oluştur).

HAFTA 2 GÖREVLERİN (web):
1. Ana sayfa rötuş: mevcut li-nooks.com ile birebir hizalama (eksik bölümleri tamamla);
   hreflang + canonical (docs/07)
2. Öğrenci web AKIŞI: /kid girişi → /kid/home (maske + raflar, mock) → /kid/book/[id] detay →
   /kid/reader/[id] okuyucu iskeleti (sayfa görüntüsü + alt kontrol barı) — mock veriyle
3. Öğretmen /dashboard ve kurum /deputy-dashboard panellerini mock veriyle doldur
   (istatistik kartları, tablolar — sözleşme tipleriyle: TeacherDashboardStats, SchoolStats)
4. /pricing: Free → Premium yükseltme akışı (UpgradeOptions mock) + Google/Apple/E-posta
   giriş seçenekleri gerçek UI (API gelince bağlanır)

KURALLAR DEĞİŞMEDİ: Zod tipleri @linooks/contracts'tan; ApiError formatı; çocuk güvenliği;
erişilebilirlik; Conventional Commits; her gün push; sır yok.

BİTTİ TANIMI (Hafta 2): web'de çocuk uçtan uca (giriş→raf→kitap→okuyucu iskeleti) mock ile
çalışıyor; 3 giriş seçeneği + yükseltme ekranı hazır; typecheck yeşil; PR açık.
```
