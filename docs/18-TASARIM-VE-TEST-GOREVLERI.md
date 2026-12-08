# 18 — Tasarım ve Test Görevleri (yeni dağılım)

**Karar (8 Aralık):** Tasarım tek elden **Codex**'e verildi. Kodlama **Codex + DeepSeek**,
test **DeepSeek + Grok**, **son test ve onay DeepSeek** (lead).

| Alan | Sahip | Kapsam |
|---|---|---|
| **Tasarım (tüm yüzeyler)** | **Codex** | Web: landing, auth, öğrenci web, okuyucu, quiz, öğretmen, kurum, admin (Book Studio). Mobil: tüm ekranların tasarım şartı (kod DeepSeek) |
| **Kodlama — Web + Admin + tasarım sistemi** | **Codex** | apps/web, apps/admin, packages/ui |
| **Kodlama — Mobil + sözleşme** | **DeepSeek** | apps/mobile, packages/contracts |
| **Test — fonksiyonel/UI** | **Grok** (yeni rol) | Admin + Web akış testleri, hata kaydı |
| **Test — mobil + entegrasyon** | **DeepSeek** | Mobil akış testleri, uçtan uca entegrasyon |
| **Son test ve onay** | **DeepSeek** | Tüm bulguların kapanışı, final QA raporu, release onayı |

> Geçiş: Grok'un elindeki Book Studio ses (adım 3) işi tamamlanıp birleştirilir; sonrasında Grok
> yalnızca test rolünde devam eder. Admin kodunun sahibi Codex olur.

---

## A) CODEX — Tasarım Devralma Promptu

```
GÖREV DEVRİ: Tasarımın tamamı ve web+admin kodlaması sende. Mevcut tasarımlar yeterli
bulunmadı; daha modern, temiz ve çocuk dostu bir görsel dil istiyoruz.

SAHİPLİĞİN: apps/web, apps/admin, packages/ui. apps/mobile + packages/contracts (DeepSeek),
docs/ (lead) — dokunma. apps/mobile'a yalnızca TASARIM ŞARTI yazarsın, kod yazmazsın.

TASARIM YÖNÜ (bağlayıcı):
- Marka korunur: baykuş maskot (4 gerçek PNG), koyu zemin + canlı vurgu, yuvarlak hatlar.
- Çocuk tarafı: oyunlaştırılmış, sıcak, büyük dokunma hedefleri (min 48dp), yüksek kontrast.
- Yetişkin tarafı (öğretmen/kurum/admin): profesyonel, sakin, veri odaklı; maskot yalnızca
  hafif dokunuş (boş durum, başarı anı).
- Modern ölçek: tipografi ölçeği, 8pt grid, yumuşak gölge, yeni motion (120-240ms), renk
  paleti renk körlüğü güvenli (durum renkleri + ikon).
- Erişilebilirlik: AA kontrast, klavye gezinme, odak halkaları, prefers-reduced-motion.
- Mevcut i18n (1013 anahtar, w1..w1013) ve canonical/hreflang korunur.

TESLİMATLAR (sırayla):
1. Tasarım sistemi v2: packages/ui içinde tokens (renk, tipografi, spacing, radius, motion),
   temel bileşen kiti (Button, Card, Badge, Input, Select, Modal, Tabs, DataTable, Mascot,
   EmptyState, StatCard, Progress) + light/dark.
2. Web: landing, /login, /login-deputy, /kid + okuyucu + quiz, /dashboard, /deputy-dashboard,
   /pricing, /privacy, /terms — hepsi yeni tasarımla; responsive + tablet + mobil.
3. Admin: shell + Book Studio 5 adım + kütüphane + araçlar + kurumlar + planlar/wallet +
   raporlar — yeni tasarımla; adım 1-2 mevcut işlev korunur, 3-4-5 tamamlanır.
4. Mobil tasarım şartı: docs/18a-MOBIL-TASARIM-SARTI.md — her ekran (S-*, P-*, Q-*) için
   layout, bileşen, renk/tipografi kullanımı, durumlar (boş/hata/offline). Kod yok.
5. QA: her büyük PR'da before/after ekran görüntüsü (apps/web/qa/screenshots/).

KURALLAR: typecheck + test yeşil; ai/codex-web/<iş> branch; PR; git add yalnızca kendi
dizinlerin (docs hariç — şart dosyasını lead'e ver). i18n anahtarlarını bozma.

BİTTİ TANIMI: Web + admin yeni tasarımla uçtan uca gezilebilir; mobil şart dosyası teslim;
tüm typecheck/test yeşil; PR açık.
```

---

## B) GROK — Test (QA) Devralma Promptu

```
GÖREV DEVRİ: Bundan sonra rolün TEST. Admin ve web akışlarının fonksiyonel/UI testini yapacaksın.
Kod değiştirme — bulguları kaydet ve raporla.

ELİNDEKİLER: Book Studio ses (adım 3) işini bitir ve commit et; sonrasında yeni role geç.

TEST ORTAMI (çalışıyor olmalı):
- Web: http://localhost:3000 · Admin: http://localhost:8081 (admin / linooks-admin / 246810)
- Mobil web önizleme: http://localhost:8082 · API: http://localhost:3001/api/v1/health
- Mock giriş: web'de herhangi kullanıcı/şifre (min 8); ebeveyn kapısı şifresi: linooks123

TEST PLANI: docs/19-TEST-PLANI.md oluştur; her senaryo: kimlik, ön koşul, adımlar, beklenen,
gerçek, durum. En az:
1. Admin: Book Studio 5 adım (genel bilgi → sayfalar sürükle-bırak → ses → quiz → yayınla),
   kütüphane filtre/arama/toplu işlem, araçlar, kurum ekleme/düzenleme, plan/kupon, wallet,
   rapor, mesaj, app-versions, home-sections
2. Web: landing (EN/RU/KY, canonical/hreflang), 3 giriş seçeneği, öğrenci akışı (raf → kitap →
   okuyucu → quiz), öğretmen paneli (sınıf/ödev/rapor/sıralama), kurum paneli (istatistik,
   sınıf/öğretmen, rapor), pricing (Free → Premium), privacy/terms, 404
3. Mobil web önizleme: dil → giriş → PIN 1111 → kitap → okuyucu → quiz → coin/rozet;
   ebeveyn kapısı → panel
4. Responsive: 390px / 768px / 1440px; klavye gezinme; odak görünürlüğü

BULGU KAYDI: docs/bugs.md — her satır: ID, uygulama, adım, beklenen, gerçek, önem
(Kritik/Orta/Düşük), ekran görüntüsü yolu (mümkünse). Kritiklerde lead'i hemen bilgilendir.

KURALLAR: Sadece docs/19-TEST-PLANI.md ve docs/bugs.md yazarsın (kod yok). Her gün 1 rapor
güncellemesi; Cuma özet rapor (docs/19 sonuna "Haftalık Özet").

BİTTİ TANIMI: ≥25 senaryo çalıştırılmış, bulgular önem sırasıyla kayıtlı, özet rapor teslim.
```

---

## C) DEEPSEEK (lead) — Mobil Kod + Entegrasyon + Final Onay

- Codex'in yeni tasarım token'larını ve `docs/18a` mobil şartını apps/mobile'a uygula
  (tema, bileşenler, ekranlar; sözleşme tipleri korunur).
- Mobil testleri + uçtan uca entegrasyon testlerini yap; Grok'un bulgularını doğrula.
- **Final QA:** tüm kritik/orta bulgular kapanmadan onay yok; `docs/20-FINAL-QA.md`:
  kapsam, test özeti, açık riskler, sürüm notları, onay imzası.
