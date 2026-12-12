# 26 — Sprint Panosu (Claude — Proje Yöneticisi)

**Son güncelleme:** 12 Aralık 2026 (Cumartesi) · **Güncelleyen:** Claude (PM) · **Ritim:** her sabah
engel kontrolü (§4), her Cuma rapor (§5), docs/16 haftalık.
**Kural:** durum yalnızca doğrulanmış kanıta dayanır. Kanıt yoksa "veri yok" yazılır, tahmin edilmez.

---

## 1) Hafta 6 hedefleri (12–18 Aralık)

Bitiş tarihleri PM önerisidir; sahibi itiraz edebilir.

| # | Hedef | Sorumlu | Durum | Bitiş |
|---|---|---|---|---|
| W6-01 | Sprint panosu (bu dosya) + docs/16 güncelleme + Cuma raporu | Claude | Taslak hazır, PR bekliyor | 12 Ara |
| W6-02 | CI engeli: kilit dosyası uyumsuzluğu | Claude | ✅ Düzeltildi: `ai/claude/fix-lockfile` (yerelde; push + PR + birleştirme bekliyor) | 12 Ara |
| W6-03 | CI engeli: GitHub hesabı faturalama kilidi | İnsan sahibi | 🔴 Açık — karar/ödeme (§2 E-01) | — |
| W6-04 | CI engeli: `biome check .` 913 hata (api 512 · admin 362 · mobile 29 · contracts 9) | Codex (api, admin, mobile), DeepSeek (contracts) | 🔴 Açık, atanmadı — öneri: her sahip kendi klasöründe `biome check --write` | 14 Ara |
| W6-05 | Web: öğrenci alanı yeni tasarım dilinde (gece gökyüzü, beyaz kartlar, alt gezinme) | Claude | ✅ Kodlandı — `ai/claude/student-web`: gezinme + profil sayfası + yeniden stillenmiş ana/keşfet/kitap. 127 web testi, axe 0 ihlal (8 sayfa × 2 genişlik), etkileşim 15/15, bağlı mod (API'siz) 36/36. Push + PR bekliyor | 14 Ara |
| W6-06 | Web: Kitaplık — Recently / Favorite / Downloaded (UI-18/19) | Claude | ✅ Kodlandı (aynı dal). Favori = cihazda; Downloaded = açıklamalı boş durum (docs/09 #10, #11) | 15 Ara |
| W6-07 | Web: Ödevler (UI-20) | Claude | ✅ Kodlandı (demo veriyle). Bağlı modda "henüz bağlı değil" — API'de ödev ucu yok (docs/09 #12) | 16 Ara |
| W6-08 | Web: Profil + rozetler + okuma geçmişi + günlük kayıt (UI-13/14/15/16) | Claude | 🟡 Kısmen — profil, rozet ayrıntısı, okuma geçmişi, günlük kayıt ve ayarlar bitti. **Yok:** rozet kutlaması UI-05–08 okuyucuya bağlı değil, UI-17 avatar özelleştirme, UI-22 Help/Mailbox/Update (docs/09 #13, #16, #17) | 17 Ara |
| W6-09 | Web: öğretmen/kurum paritesi (P1–P12) — her PR'da öncesi/sonrası karşılaştırma | Claude | ✅ Doğrulandı — 12 portal sayfası × 3 genişlik = 36 görüntü, `main` ile piksel birebir aynı. Sürekli kontrol: her PR'da yinelenir | her PR |
| W6-10 | Mobil UI-01…UI-22 (docs/24) | Codex | ❓ Veri yok — `apps/mobile`'da `main` üzerindeki son commit 9 Aralık | 18 Ara |
| W6-11 | API: CI yeşil, OAuth `.env.example` + README, B-01 canlı kabul | Codex | 🟡 Kısmen — B-01 için Google Cloud uygulaması + Apple Services ID gerekiyor (insan eylemi) | 18 Ara |
| W6-12 | Admin: TTS/store rötuşu, yeni tasarımla tutarlılık | Codex | ❓ Veri yok — son admin commit 11 Aralık (TTS kuyruğu) | 18 Ara |
| W6-13 | Test planı `docs/19-TEST-PLANI.md` + UI-01…22 karşılaştırması + `docs/bugs.md` | Grok | 🔴 `docs/19` hiçbir dalda yok (§2 E-04) | 14 Ara |
| W6-14 | Entegrasyon testleri, bulgu triyajı, `docs/20-FINAL-QA.md` | DeepSeek (lead) | ❓ Veri yok — `docs/20` yok | 18 Ara |

---

## 2) Engeller (12 Aralık'ta doğrulandı)

| # | Engel | Kanıt | Etki | Karar / sahibi |
|---|---|---|---|---|
| E-01 | GitHub hesabı faturalama nedeniyle kilitli | Son `main` CI çalışması (`48851094461`) açıklaması: "The job was not started because your account is locked due to a billing issue." Son 12 çalışmanın (9–11 Aralık) hepsi `failure`; nedeni 11 Aralık'taki çalışmalar için doğrulandı (Codex raporu da aynısını kaydetmiş). 9–10 Aralık çalışmalarının nedeni bakılmadı | Doğrulanan çalışmalarda hiçbir adım koşmadı; yeşil/kırmızı bilgisi yok | **İnsan sahibi:** GitHub faturalamasını çöz |
| E-02 | `pnpm-lock.yaml` `main`'de güncel değildi | `pnpm install --frozen-lockfile` → `ERR_PNPM_OUTDATED_LOCKFILE` (apps/web `tsx` kaydı yok, `@types/react` ayrışmış) | CI'ın ilk adımı kırılırdı | ✅ `ai/claude/fix-lockfile`: tek dosya, +9/−43, `frozen install` geçiyor. **Lead:** birleştir |
| E-03 | Lint: `biome check .` 913 hata, 84 uyarı | Klasör bazında: api 512 · admin 362 (+84 uyarı) · mobile 29 · contracts 9 · **web 0 · ui 0** | Faturalama çözülse bile CI `lint` adımında kırmızı kalır | Sahipler: W6-04 |
| E-04 | `docs/19-TEST-PLANI.md` yok | `git log --all -- docs/19*` boş; çalışma dizininde de yok. `docs/bugs.md` B-11 "docs/19 teslim (55 satır)" diyor | Test kapsamı ve Grok'un Cuma özeti için yer yok | **Grok:** dosyayı commit'le veya B-11'i düzelt |
| E-05 | Hafta 5 PR'ları (#5–#10) taslak (draft) ve CI'sız birleşti | GitHub API: `draft=true`, `merged=true` | `main` doğrulanmamış kodla ilerliyor | **Lead:** birleştirmeden önce yerel kalite kapısı çıktısını (§4) PR'a iste |
| E-06 | Sahiplik tabloları birbiriyle çelişiyor | `README.md`: Codex = api+web+ui, Claude = "—". `docs/04`/`docs/25`: Claude = web, Codex = api+admin+mobile. `docs/05`: web+ui = Claude, admin = Grok, mobile = DeepSeek | PR "ihlal" reddi belirsiz; `packages/ui` sahibi tanımsız | **Lead:** README + docs/05'i docs/25'e göre güncelle. Geçici kabul: `packages/ui` web sahibinde (Claude), yalnızca ekleme |
| E-07 | B-01: gerçek Google/Apple girişi kabul edilemedi | `apps/api/qa/week5-report.md`: Google Cloud uygulaması ve Apple Services ID oluşturulmamış | OAuth yalnız yerel/stub doğrulandı | **İnsan sahibi** (Apple için kayıtlı HTTPS alan adı gerekir) |
| E-08 | Dal hijyeni | Ortak klasörde `ai/grok/book-studio-audio` yerelde `main` ile aynı commit'te (lead'in commit'i Grok'un dalında); `origin` üzerindeki kopyası 14f894f5'te | Grok o daldan push ederse kafa karışıklığı | Düşük. Lead: docs/05 "Tek Çalışma Dizini" §4 |

---

## 3) Birleştirmeye hazır listesi (lead için)

**Açık PR yok.** GitHub'da #1–#10'un tamamı kapalı (8'i birleşmiş; #2 `design-v2` birleşmeden kapanmış, içeriği
`ec9c6ab9` ile `main`'e alınmış).

| Sıra | Dal | İçerik | Durum |
|---|---|---|---|
| 1 | `ai/claude/fix-lockfile` | Kilit dosyası düzeltmesi (E-02) | ✅ Hazır — `frozen install` geçiyor. Push + PR bekliyor |
| 2 | `ai/claude/sprint-board` | Yalnız docs: bu pano, docs/16, docs/09 maddeleri | ✅ Hazır — push + PR bekliyor |
| 3 | `ai/claude/student-web` | Öğrenci web yeni tasarım + kitaplık + ödev + profil/rozet/günlük/ayarlar (`fix-lockfile` üzerine kurulu, onunla birlikte birleşmeli) | ✅ İncelemeye hazır — testler, erişilebilirlik ve parite kanıtı PR metninde. Push + PR bekliyor. Eksikler W6-08'de |

**Eski dallar (silme önerisi — silmeyi lead onaylar):** `origin/ai/codex-web/homepage-polish` ve
`origin/ai/deepseek/mobile-h2` (aynı commit `7c7339e4`; içeriği `main`'de `2069cafb` olarak var),
`origin/ai/grok/book-studio` (yerini `143a4084` almış).

---

## 4) Sabah kontrolü (yeniden çalıştırılabilir)

```bash
# 1) Uzaktaki durum
git fetch origin --prune
git branch -r --no-merged origin/main          # birleşmemiş dallar
git log origin/main --since="1 day ago" --format='%cs %an %s'

# 2) PR'lar ve CI (depo herkese açık; gh gerekmez)
curl -s "https://api.github.com/repos/ademtkn/li-nooks2.0/pulls?state=open"
curl -s "https://api.github.com/repos/ademtkn/li-nooks2.0/actions/runs?per_page=5"
# Kilit nedeni (son çalışma kimliği ile):
curl -s "https://api.github.com/repos/ademtkn/li-nooks2.0/check-runs/<job-id>/annotations"

# 3) Yerel kalite kapısı (CI'ın yaptığı sırayla)
pnpm install --frozen-lockfile
node_modules/.bin/biome check .                # bugün: 913 hata (E-03)
pnpm typecheck                                 # bugün: 7/7
pnpm build                                     # bugün: 4/4
pnpm --filter @linooks/web test                # bugün: 110/110
pnpm --filter @linooks/api test

# 4) Klasör bazında lint (kimin hatası?)
for d in apps/web packages/ui packages/contracts apps/api apps/admin apps/mobile; do
  echo "$d: $(node_modules/.bin/biome check $d 2>&1 | grep -E '^Found [0-9]+ errors')"; done
```

> `typecheck` ve `build`'i tek `turbo run typecheck build` komutunda birleştirmeyin: paralel çalışınca
> `build`, `typecheck`'in okuduğu `.next/types` dosyalarını silip yanlış hata üretebilir.

---

## 5) Cuma raporu — Hafta 5 kapanışı (Cuma 11 Aralık; 12 Aralık'ta yazıldı)

Bir sonraki rapor: **Cuma 18 Aralık** (Hafta 6).

**Bitenler** (kaynak belirtilmiştir)
- API: OAuth (Google/Apple), abonelik + test ödeme taslağı, kapsamlı raporlar + CSV dışa aktarma, TTS kuyruğu — 385 birim / 93 HTTP entegrasyon testi *(Codex raporu; bugün yeniden çalıştırılmadı)*.
- Web: sağlayıcı girişi, fiyatlandırma, öğretmen/kurum raporları (PR #9) *(Codex raporu)*.
- Admin: TTS kuyruğu + güvenli bağımsız formlar (PR #10) *(Codex raporu)*.
- Roller yeniden dağıtıldı: Claude = PM + web, Codex = api/admin/mobile, Grok = test, DeepSeek = test lideri + son onay (docs/25).
- UI/UX referansı (22 ekran) repoya alındı (docs/24).

**Bugün doğrulananlar** (12 Aralık, `main` + kilit düzeltmesi üzerinde)
- `typecheck` 7/7 · web testleri 110/110 · `build` 4/4 (web, admin derlendi) · `frozen install` geçiyor (düzeltmeden sonra).
- Lint: web ve ui temiz; diğer klasörlerde 913 hata (E-03).

**Kalanlar**
- Mobil uygulamanın yeni tasarıma geçişi (UI-01…22) — `main`'de 9 Aralık'tan beri mobil commit yok.
- `docs/19` ve `docs/20` depoda yok. B-01 canlı OAuth kabulü.
- Web: yeni tasarım + kitaplık/ödev/profil/rozet **kodlandı** (W6-05…08, `ai/claude/student-web`); rozet kutlamasının okuyucuya bağlanması, avatar özelleştirme ve Help/Mailbox/Update kaldı.

**Riskler**
1. Son CI çalışmalarının tamamı `failure`; 11 Aralık'takilerde neden faturalama kilidi (E-01). Kilit açılsa bile `lint` kırmızı kalır (E-03); kilit dosyası sorunu (E-02) düzeltildi. Birleştirmeler yerel kontrole dayanıyor.
2. Hafta 5 PR'ları taslak ve CI'sız birleşti (E-05).
3. Sahiplik tabloları çelişiyor (E-06).
4. Mobil tarafta üç gündür görünür ilerleme yok (W6-10) — tek satırlık durum güncellemesi gerekiyor.

**Hafta 6 önerisi**
1. İnsan sahibi faturalamayı çözsün; ardından owner'lar `biome --write` geçişini yapsın. Her PR'a yerel kalite kapısı çıktısı eklensin.
2. Codex: önce mobil UI-01…22; admin rötuşu sonra.
3. Grok: ilk iş `docs/19`'u commit'lemek; sonra UI-01…22 karşılaştırması.
4. Lead: README/docs/05 sahiplik düzeltmesi; eski dalları temizleme onayı.
5. Claude: web yeni tasarım dili ve öğrenci ekranları (W6-05…09), her PR'da öncesi/sonrası görüntü.

---

## 6) Günlük not

| Tarih | Not |
|---|---|
| 12 Ara | Rol atandı. Depo, CI, lint, kilit dosyası ve dal durumu denetlendi (E-01…E-08). `fix-lockfile` hazırlandı. Web "önce" görüntüleri alındı. Öğrenci web (W6-05…08) kodlandı ve yerelde doğrulandı: 127 web testi, `tsc` temiz, `next build` geçti, axe 0 ihlal, 15/15 etkileşim, bağlı mod 36/36, 36/36 portal görüntüsü `main` ile aynı. Bulunan hata giderildi: bazı Chrome'larda Kırgızca tarih cihaz diliyle (Türkçe) çıkıyordu. Sözleşme/API soruları docs/09 #10–#18'e yazıldı. |
