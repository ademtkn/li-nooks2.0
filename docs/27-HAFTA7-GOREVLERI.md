# 27 — Hafta 7 Görevleri (12 Aralık)

## Bu turun durumu

| Kontrol | Sonuç |
|---|---|
| Typecheck (5 paket) | ✅ 5/5 |
| API testleri | ✅ **390/390** (37 suite) |
| Web testleri | ✅ **127/127** |
| Admin testleri | ✅ **42/42** |
| Lint (`biome check`, 583 dosya) | ✅ **0 hata** (contracts'taki 9 hata lead tarafından düzeltildi) |
| Servisler | ✅ web 200 · admin 307 · mobil web 200 · API health 200 |
| Mobil ekranlar | 27 dosya: giriş (iki kapı + kayıt + profil), ana/keşfet/arama, kitap/okuyucu/quiz, kitaplık, ödevler, rozetler(?), okuma geçmişi, avatar, mağaza, mesaj, ayarlar, ebeveyn alanı |

**Birleştirilen:** Claude `fix-lockfile` + `sprint-board` + `student-web`, Codex `week6-api-readiness` + `mobile-reference-ui` + `week6-admin-polish`.
**Kurtarılan:** `docs/19-TEST-PLANI.md` (Grok'un planı — branch'e hiç commit edilmemişti, stash'ten alındı).

## ⚠️ İnsan sahibinin çözmesi gereken engeller

| # | Engel | Etki |
|---|---|---|
| E-01 | GitHub hesabı faturalama nedeniyle kilitli | CI çalışmıyor (12 çalışma başarısız) — **faturalamayı çözün** |
| E-06 | Google Cloud OAuth uygulaması + Apple Services ID yok | B-01 canlı OAuth kabulü yapılamıyor |
| E-07 | TestFlight/EAS kimlikleri (Apple Developer, bundle id imzası) | Mağaza derlemesi alınamıyor |

---

## A) CODEX — Mobil final + CI + admin

```
HAFTA 7:

1. MOBİL — UI-01…22 kontrol listesini kapat (docs/24):
   - Eksikler: rozet kutlaması (UI-05–08) okuyucu bitişine bağlı; tarih seçici (UI-20 due date);
     kitaplık sekmeleri (Recently/Favorite/Downloaded) gerçek filtre; avatar özelleştirme (UI-17)
     yatay seçici + Update; ayarlar (UI-22) Help/Mailbox/Update satırları.
   - Her ekran için boş/hata/offline durumu; EN/KY/RU; tablet NavigationRail; örnek veri yok.
2. EAS/mağaza hazırlığı: apps/mobile/eas.json (development/preview/production), app.json ikon +
   splash + bundle id com.li-nooks.app; README'de build talimatı.
3. CI: GitHub faturalaması çözüldüğünde ilk yeşil koşuyu al; `pnpm install --frozen-lockfile` +
   typecheck + test + build adımları yeşil olmalı. (Billing çözülmezse yerel kanıt + rapor.)
4. Admin: TTS/store rötuşu + yeni tasarım diliyle tutarlılık; hata durumları.

KURAL: apps/web (Claude), packages/contracts (lead). Her PR: ekran görüntüsü + testler yeşil.
BİTTİ: UI-01…22 tamam veya gerekçeli birleşik; eas.json + ikon hazır; CI yerel/uzak yeşil.
```

## B) CLAUDE — PM + web kalanlar

```
HAFTA 7:
1. PM: docs/26-SPRINT.md'yi Hafta 7 ile güncelle (W7-01…); her sabah engel kontrolü;
   docs/16 haftalık; Cuma raporu; PR'ları incele, lead'e "birleştirmeye hazır" listesi.
2. Web kalanlar (UI referansı docs/24):
   - UI-05–08 rozet kutlaması: okuyucu bitişinde tetiklenen modal (tek bileşen).
   - UI-17 avatar özelleştirme (yatay seçici + Update) — web profil.
   - UI-22 Help / Mailbox / Check Update satırları + dil listesine Kırgızca.
   - Kırgızca i18n: web locales'te eksik anahtarları tamamla; {placeholder} korunur.
3. Öğretmen/kurum paritesini her PR'da doğrula (P1–P12) — regresyon yok.
KURAL: apps/mobile+api+admin (Codex), contracts (lead), docs/19+bugs (Grok).
BİTTİ: web UI-01…22 eksikleri kapandı; sprint panosu güncel; Cuma raporu.
```

## C) GROK — QA turu

```
HAFTA 7:
1. Mobil web (8082): UI-01…22'yi tek tek docs/24 ile karşılaştır (var/eksik/farklı) — özellikle
   rozet kutlaması, kitaplık sekmeleri, ödev sayacı/tarih (Invalid Date yok), avatar, ayarlar.
2. Web (3000): öğrenci akışı + öğretmen/kurum panelleri regresyonu.
3. Admin (8081) + API (3001): TTS/store/rapor hata ve boş durumları.
4. Bulgular docs/bugs.md (Kritik/Orta/Düşük + ekran görüntüsü); Cuma özet (docs/19 sonu).
KURAL: yalnızca docs/19 + docs/bugs.md. Not: docs/19 artık repoda (lead kurtardı).
```

## D) DEEPSEEK (lead) — Entegrasyon + final QA

- Bu turda: lint 0'a indirildi (contracts düzeltildi), docs/19 kurtarıldı, 6 branch birleştirildi.
- Sırada: mobil web ↔ API ↔ admin entegrasyon testleri; bulgu triyajı; `docs/20-FINAL-QA.md`
  (kapsam, test özeti, açık riskler, sürüm notları, onay); sözleşme değişiklikleri.
