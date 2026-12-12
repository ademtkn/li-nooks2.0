# Hafta 6 — API kalite ve uzak CI denetimi

Denetim tarihi: 12 Aralık 2026. Uygulama kapsamı `apps/api`; kullanıcının sonradan verdiği
dar istisnayla yalnız kök `pnpm-lock.yaml` ve `biome.json` da düzeltildi. Kök workflow,
web, contracts ve UI kaynakları bu alt görevde değiştirilmedi. Repo ve API atalarında
`AGENTS.md` bulunmadı.

## GitHub Actions: kod başlamadan engelleniyor

Son incelenen API PR koşusu [CI #22](https://github.com/ademtkn/li-nooks2.0/actions/runs/48861119690),
`ai/codex/week6-api-readiness` / `c8d740bdbbb51ff6ed7e92f0b709b41cd62faee3` için failure
durumunda. Public REST ile [check işi](https://github.com/ademtkn/li-nooks2.0/actions/runs/48861119690/job/150251983685)
ve annotation yeniden okundu: `steps: []`; hesap faturalama sorunu nedeniyle kilitli,
iş hiç başlamamış. Daha önceki [main CI #21](https://github.com/ademtkn/li-nooks2.0/actions/runs/48851094461)
aynı engeli taşıyordu. Bu, test veya derleme hatası kanıtı değildir. Hesap sahibinin kilidi
kaldırmasından sonra CI yeniden çalıştırılmadan uzak CI yeşil denemez.

Yalnız public repository/job/annotation bilgisi okundu; ödeme bilgileri veya hesap ayarları
okunmadı/değiştirilmedi, workflow tekrar tetiklenmedi.

## Onaylanıp uygulanmış kök düzeltme yaması

[week6-ci-root.patch](week6-ci-root.patch) yalnız `pnpm-lock.yaml` ve `biome.json` içindir.
Kullanıcının bu iki dosyaya verdiği açık istisnadan sonra bağlamı dry-run ile kontrol edilip
uygulandı. Başka kök dosyaya veya ortak checkout/index/branch durumuna yazılmadı.
API PR'ı ayrı çalışma ağacında hazırlandı. Contracts biçim yaması yalnız QA artifact'idir;
sekiz sözleşme kaynağı için izin bekleniyor ve uygulanmadı.

- Donuk kurulum mevcut manifestlerde `ERR_PNPM_OUTDATED_LOCKFILE` üretiyor. UI/web
  `@types/react` manifesti `~19.3.3` isterken lockfile `^19.0.0 / 19.0.14` tutuyor;
  admin manifestindeki `tsx` da importer'a eksik yazılmış. Yama, pnpm 9.15'in çevrimdışı
  canonical lock güncellemesidir; React peer snapshot'ları da birlikte eşleşir.
- Tüm yedi workspace manifesti ve mevcut lockfile `apps/api/.runtime` altında geçici
  kopyaya alındı. Çevrimdışı güncellemeden sonra aynı kopyada
  `install --lockfile-only --frozen-lockfile --offline --ignore-scripts` **geçti**.
  Geçici kopya temizlendi. Onaydan sonra gerçek kökte de mevcut store seçilerek
  `pnpm install --frozen-lockfile --lockfile-only --ignore-scripts --offline --store-dir .pnpm-store`
  **geçti** (yedi workspace). Bu, lockfile doğrulamasıdır; tam bağımlılık kurulumu iddiası
  değildir. Varsayılan store ile ilk deneme modül dizinlerini yeniden kurmayı önerdi;
  bu öneri onaylanmadı ve başarı olarak sayılmadı.
- Kök Biome ayarı Nest parameter decorator'larını parse edemiyor. Yama yalnız API
  kapsamına mevcut API parser/`useImportType` politikasını taşır; Drizzle metadata ve
  kaydedilmiş API QA JSON çıktılarının formatter farklarını dışlar. Kopyalanmış gerçek
  Nest controller, aday ayarla ve onay sonrası gerçek kök ayarla başarılı denetlendi.
  API kaynak lint'i kapatılmadı.
- Workflow'daki mevcut API test komutu yerelde testleri başarıyla çalıştırdı; kanıtsız
  test bayrağı/workflow değişikliği önerilmedi. Başka paketlerin lint/test/build sonuçları
  bu API denetiminden türetilmez.

Çevrimdışı çözümlemede mobil Expo/Metro/TypeScript peer uyarıları da görüldü. Bunlar frozen
lock doğrulamasını durdurmadı; mobil sahibi sürüm uyumluluğunu kendi kalite kapısında ele alır.
Manifestler başka bir görevde değişirse frozen doğrulama tekrar yapılmalıdır.

## API'ye ait düzeltmeler

`pnpm --filter @linooks/api lint`, API'nin Nest uyumlu Biome yapılandırmasını kullanır.
Jest, `.tooling`, `.runtime`, `.cache` ve `dist` kopyalarını module taramasından dışlar;
geçici worktree'lerdeki yinelenen paket adları artık test keşfini kirletmez. Drizzle metadata
JSON'u yeniden biçimlendirilmedi, mevcut migration semantiği değiştirilmedi.

OAuth gerçek ayar matrisi `.env.example` ve README'de güncellendi. Çalışma ortamında Google
client ID, Apple client ID ve callback listesi yapılandırılmamıştı; yalnız doluluk bilgisi
okundu. Gerçek değerler veya token'lar çıktılanmadı. **B-01 canlı sağlayıcı kabulü açık**;
yerel sentetik testler izin ekranı, iptal veya canlı ID token kabulü yerine geçmez.

## Çocuk profil ve ödev API kapsamı

- `GET /kids/:kidId/badges`: veli token'ı + eşleşen `X-Kid-Id` + PIN kanıtı; yalnız gerçek
  `badge_awards` kayıtları, sayfalama ve süreli imzalı ikonlar. İç kural/medya anahtarı yoktur.
- `GET /store/items`: `equipped` seçili çocuğun gerçek avatar referansıdır; kardeşe taşınmaz.
  Aktif/ücretsiz avatar seçim politikası create/update transaction'ında satır kilidiyle
  yeniden kontrol edilir. Ücretli avatar seçimi 403; satın alma/paid ownership eklenmedi.
- `GET /assignments`: `assignment_kids` hedefi ve aktif sınıf/okul üyeliği gerekir;
  class-code hint, query veya body kimliği erişimi genişletemez. Yalnız published kitap,
  gerçek imzalı kitap özeti ve seçili çocuğun `kidIds`/tek kişilik ilerlemesi döner.
  Sınıf roster kimlikleri ve başka çocukların ilerlemesi gönderilmez.
- `0005_assignment_reads.sql` yalnız additive DDL'dir: iki tablo, ortak enum, FK/index ve
  sonlu tarih denetimi. INSERT/seed veya öğretmen yazma ucu yoktur. Üretim tablosu boşsa
  API boş liste döndürür; örnek öğrenci/ödev uydurmaz. Teacher/deputy okuma bu turda 403'tür.

Ödev tarihinin `null` kalması, bozuk tarihin reddi, tamamlanmamış işin gecikme hesabı,
çapraz çocuk/PIN/okul izolasyonu ve avatarın eşzamanlı fiyat/durum değişimi sentetik
fixture'larla sınanır. HTTP çalıştırıcısı ayrı DB/Redis namespace kullanır.

## Son kontroller

- API lint: **160 dosya geçti**. API typecheck: **geçti**. API unit: **390/390 geçti**
  (37 suite). İzole yeni profil/rozet/avatar/ödev HTTP turu: **7/7 geçti**; ardından PIN
  ve gerçek class-code hint senaryoları güçlendirildi, son HTTP turunda yeniden doğrulanır.
- Final assignment kaynaklarıyla `pnpm --filter @linooks/api build`: **geçti**.
  Kök ajanın son Nest/webpack çalıştırması yaklaşık 103 saniyede tamamlandı (session 31152).
  Yerel kaynak derlemesi, container image/migration veya canlı sağlık kanıtı sayılmaz.
- Tam HTTP denemesinde TTS suite geçti; content suite hazırlık ve temizlik kancaları
  90 saniyede zaman aşımına uğradı. Çalıştırıcının toplam süresi doldu; bu tur başarılı
  sayılmaz. Aynı aralıkta canlı API health ve sınırlı `docker ps` denemeleri de zaman
  aşımına uğradı. Geçici test DB/Redis kaynakları yalnız o koşuya ait adlarla temizlenir;
  üretim/geliştirme verisi ve başka projelerin container/ayarları değiştirilmez.
- Docker API yeniden derleme denemesi, Dockerfile frontend çözümünde motorun yanıt
  vermemesi üzerine yalnız kendi CLI süreci kesilerek durduruldu (exit 130). Daemon,
  başka projeler veya kalıcı PostgreSQL/Redis volume'leri değiştirilmedi. API kaynakları
  donduruldu; canlı 0005 migration ve curl kanıtı kök ajana devredildi. Yeni image çalışmadan
  yeni uçlar canlıda hazır sayılmaz. [Yeniden başlatma kontrolü](week6-runtime-readiness.md).
- İlk kök `biome check .` salt okunur denemesinde **245 hata/25 uyarı** bulundu (977 dosya).
  Örnekler admin generated `tmp`, admin config/QA ve `.github` runtime kaynaklarıdır.
  Bu sayı o ilk denemeye aittir; sonraki kök düzeltmelerin güncel sonucunu göstermez.
  API özel lint başarısı bütün repo lint başarısı değildir.

Uzak CI sonucu yukarıdaki faturalama engelinden bağımsız bir başarı gibi sunulmaz.
