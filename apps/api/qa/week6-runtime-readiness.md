# Hafta 6 — API çalışma ortamı devir notu

Tarih: 12 Aralık 2026. Bu not uygulama kaynağının yerel doğrulamasını canlı Docker
doğrulamasından ayırır. PostgreSQL/Redis kalıcı verileri ve özel medya dizini korunmuştur.

## Doğrulanan

- API lint: **160 dosya geçti**.
- API typecheck: **geçti**.
- API unit: **390/390 geçti**, 37 suite.
- Final assignment kaynaklarıyla `pnpm --filter @linooks/api build`: **geçti**;
  son Nest/webpack çalıştırması yaklaşık 103 saniyede tamamlandı (kök ajan, session 31152).
- Yeni profil/rozet/avatar/ödev izole HTTP testleri: **7/7 geçti**. Sonrasında aynı
  yedi testte PIN doğrulanmamış çocuk ve gerçek class-code hint senaryoları güçlendirildi;
  bunların son kaynakla tekrar koşusu henüz tamamlanmadı.
- Kullanıcının yalnız `pnpm-lock.yaml` ve `biome.json` için onayladığı
  [kök yama](week6-ci-root.patch) dry-run sonrası uygulandı. Gerçek kökte yedi workspace
  için frozen/offline **lockfile-only** kontrolü ve gerçek Nest controller'ın kök Biome
  kontrolü geçti. Workflow veya ortak checkout/index/branch değiştirilmedi; API PR'ı
  ayrı çalışma ağacında hazırlandı. Contracts format yaması yalnız QA artifact'idir,
  sözleşme kaynaklarına uygulanmadı.

## Tamamlanmamış çalışma ortamı doğrulaması

Tam HTTP koşusunda TTS suite geçti; content hazırlık/temizlik kancaları 90 saniyede
zaman aşımına uğradı, sonra çalıştırıcının toplam süresi doldu. Aynı aralıkta canlı
`127.0.0.1:3001/api/v1/health` ve 15 saniyeyle sınırlı `docker ps` yanıt vermedi.
Bu deneme tam HTTP başarısı sayılmaz ve belirli bir kaynak hatasına bağlanamaz.

Docker yeniden derleme CLI'si Dockerfile frontend çözümünde beklerken yalnız bu komut
Ctrl-C ile kapatıldı (exit 130). Docker daemon yeniden başlatılmadı; başka projelerin
container'ları veya Docker kaynak ayarları değiştirilmedi. Yerel final API kaynak build'i
geçti; container image build'i, canlı `0005_assignment_reads.sql` migration, health ve
gerçek curl profil kanıtı henüz doğrulanmadı. API uygulama kaynakları donduruldu.

Zaman aşımına uğrayan test koşusunun wrapper'ı temizliği erteledi:
`linooks_test_b0f4432cf2882a79` ve Redis DB15 içindeki
`linooks-test-b0f4432cf2882a79:*`. Bu koşuya özel ek temizlik denemesi yapıldı fakat son
çıktısı doğrulanamadı; ortam erişilebilir olduğunda yalnız bu adların varlığı kontrol edilir.
Geliştirme DB'si, Redis DB0 veya başka test namespace'leri temizlenmez.

Motor yeniden erişilebilir olduktan sonra kök ajan sırayla:

1. `./apps/api/scripts/dev.sh` ile final image build ve additive migration'ı tamamlar;
   mevcut PostgreSQL/Redis volume'leri ve private media bind'ı korur.
2. Health 200 ve bağımlılıkların gerçek yanıtını doğrular.
3. `pnpm --filter @linooks/api test:integration --testPathPattern=kid-profile.integration-spec --testTimeout=90000`
   ve tam izole HTTP koşusunu, başka ağır build ile çakıştırmadan çalıştırır.
4. Özel yerel credential dosyasını yalnız süreç belleğinde okuyarak sentetik veliyle
   login → çocuk listesi → PIN → rozet/ödev/store GET uçlarını curl ile ve ortak
   sözleşmelerle doğrular; parola, PIN veya token çıktılanmaz. Assignment tablosunun
   gerçek boş listesi kabul edilir; örnek ödev/roster uydurulmaz. Kendi oturumu kapatılır.

Host pnpm için mevcut yerel bin yolu gerekebilir:
`PATH="$PWD/apps/api/.tooling/node_modules/.bin:$PATH"`.

## Uygulama dışında kalan kabul engelleri

Son incelenen API PR [CI #22](https://github.com/ademtkn/li-nooks2.0/actions/runs/48861119690),
`c8d740bd` için failure; [check işi](https://github.com/ademtkn/li-nooks2.0/actions/runs/48861119690/job/150251983685)
public REST ile doğrulandı: sıfır adım, annotation faturalama kaynaklı hesap kilidi bildiriyor.
Hesap sahibi kilidi kaldırıp CI tekrar koşmadan uzak CI yeşil sayılamaz. Workflow yeniden
tetiklenmedi; ödeme veya hesap ayarları okunmadı/değiştirilmedi.

Google/Apple client ID ve callback yapılandırması sağlanmadı; `.env.example`/README gerçek
kurulumu açıklar. **B-01 canlı OAuth kabulü açıktır**. Sentetik testler gerçek sağlayıcı
izin/iptal/token kabulünü doğrulamaz. Secret veya sağlayıcı hesabı ayarı uydurulmadı.

Kök repo lint denemesi API dışında kalan dosyalarda hatalıdır; API lint başarısı tüm
workspace'in lint/build/test başarısı olarak sunulmaz. Ayrıntı: [CI denetimi](week6-ci.md).
