# Hafta 5 — bağlı web akışları

11 Aralık 2026, yerel sentetik veri. `NEXT_PUBLIC_USE_API=true` ile üretim derlemesi
başlatıldı. API, Docker Compose üzerinde `http://localhost:3001/api/v1` adresinde çalıştı.

- Web testleri **110/110**, workspace typecheck **7/7 görev**, web build **PASS**.
- `/login` veli sekmesi ve `/kid` bireysel kapısı gerçek Google/Apple yönlendirmesini
  başlatır. E-posta kayıt önizlemesi ayrı ve demo etiketlidir. Sağlayıcı ayarları yokken
  anlaşılır hata gösterildi; sahte oturum açılmadı. Canlı sağlayıcı hesabıyla giriş henüz
  doğrulanamaz: kullanıcı Google Client ID / Apple Services ID oluşturmadığını bildirdi.
- `/pricing` gerçek `GET /plans`, `/subscriptions/me`, `/subscriptions/upgrade-options`,
  `/subscriptions/checkout` ve `/subscriptions/redeem` uçlarını kullanır. Sentetik veliyle
  Free ve 1 KGS test planı yüklendi. Checkout gerçek pending intent üretti; ücretsiz erişim
  kendiliğinden değişmedi, gerçek ödeme alınmadı. İmzalı webhook sunucu testlerinde doğrulandı.
- `/dashboard/reports` ve `/deputy-dashboard/reports` gerçek sentetik öğretmen/kurum
  hesaplarıyla bağlandı. Yetkili sınıflar `GET /classes` kaynağından, sayılar `POST /reports`
  kaynağından yüklendi. Okunan kitap 1, sayfa 4, quiz 4 ve coin 5 mevcut yerel DB kaydıdır;
  UI'da uydurulmadı. Öğretmen CSV işi queued → ready oldu ve imzalı bağlantı döndü.
- Panelin diğer bölümleri mevcut demo çalışma alanıdır; üst demo bildirimi bu bölümler için
  korunur. Rapor kartı kendi `Live API` hesabını açıkça gösterir. API hatası mock veriye
  sessiz geçiş yapmaz. Bağlantı yokluğu/tekrar, boş sonuç, süresi dolan oturum ve export
  durumları ayrı gösterilir; tüm cevaplar ortak Zod sözleşmelerinden ayrıştırılır.

OAuth tokenları URL parametrelerine veya local/sessionStorage'a yazılmaz. Google fragment'i
istemcide hemen temizlenir. Apple `form_post` dönüşü sunucuda doğrulanıp 60 saniyelik şifreli
HttpOnly handoff çereziyle RAM oturumuna aktarılır. Başlangıç state çerezi + Redis nonce/state
ve callback origin denetimleri test edildi. `API_URL`, `OAUTH_WEB_ORIGIN` ve en az 64 karakter
sunucuya özel `OAUTH_COOKIE_SECRET` için [ortam örneği](../.env.example) ve
[OAuth API rehberi](../../api/qa/week5-oauth.md) kullanılır. Apple kayıtlı HTTPS alan adı ister.
Güvenilir ingress olmadan Next proxy kullanıcıları API IP kotasını paylaşır; üretim
yerleşiminde imzalı istemci kimliği/edge rate limit ayrıca yapılandırılmalıdır.

Ekran kanıtları gerçek Chrome UI etkileşimlerinden, değişiklik yapılmadan kaydedildi:

- [Sağlayıcı ayarı yokluğu](screenshots/week5/after_oauth_unavailable.png)
- [Checkout test intent'i](screenshots/week5/after_checkout_stub.png)
- [Öğretmen API rapor bağlantısı](screenshots/week5/after_teacher_api_report.png)
- [Kurum API rapor bağlantısı](screenshots/week5/after_school_api_report.png)

Karşılaştırma için repoda önceden bulunan
[plan önizlemesi](screenshots/premium-preview.png) ve
[öğretmen paneli](screenshots/original-parity/after_teacher_desktop.png) referansları korunur;
bunlar bu tur yeniden çekilmiş main görüntüleri olarak sunulmaz. Video kayıt aracı bu yerel
oturumda mevcut değildi. Canlı Google/Apple sonucu yerine test tokenı görüntüsü üretilmedi.
