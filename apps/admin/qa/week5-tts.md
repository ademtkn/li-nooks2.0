# Hafta 5 — gerçek API ses işi

11 Aralık 2026. `NEXT_PUBLIC_USE_MOCKS=false` ile admin production build ve başlangıç;
Docker API `localhost:3001/api/v1`, yalnız sentetik hesap/kitap/sayfalar.

- Admin testleri **39/39**, typecheck, Biome ve API modunda production build **PASS**.
- Mevcut demo OTP kapısı, kütüphane ve beş adımlı Studio korunur. Store CRUD gerçek
  `/admin/store-items` proxy'sine bağlıdır; oturum yenilendikten sonra geçici `/auth/me`
  hatası dönerse döndürülen yeni HttpOnly çerezler artık kaybolmaz. Regresyon testi var.
- Ses adımındaki ayrı API kartına gerçek sentetik admin hesabı bağlandı; açıkça seçilen
  API kitap **87** (`[TTS STUB] Synthetic narration`, EN, draft, 3 sayfa) yüklendi.
  Yerel Studio kitabı 2 ile API kimliği otomatik eşleştirilmedi.
- Kullanıcı test tonu onayı sonrası gerçek BullMQ işinin **Kuyrukta → Test tonu hazır**
  durumları izlendi. Üç eksik ses dolduruldu. Birinci imzalı MP3 tarayıcıda sonuna kadar
  oynadı; zaman çizelgesi **1.071 s** gösterdi. Kalıcı public medya URL'si üretilmedi.
- Polly stub konuşma üretmez. Var olan sayfa sesleri korunur; başarısız/eksik Redis işi
  sınırlı uzlaştırma/yeniden teslim ile yönetilir. API HTTP/TTS recovery testleri final
  **93/93** API entegrasyon koşusunda geçti.
- 401/403 durumunda kart gerçek API girişini yeniden açar. Yerel demo sonucu API başarısı
  olarak gösterilmez. Kimlik bilgileri veya bearer tokenlar ekran kanıtına konulmadı.

Tarayıcı kontrolünde API kartının yerel Studio `<form>` içine yerleştiği ve sentetik
kimlik bilgisini varsayılan GET query'sine taşıyabildiği saptandı. Kart ana formun dışına
alındı; ilgili tüm parola formları açık POST kullanır. Bileşen ağacını genişleten AST
regresyonu iç içe formu ve POST eksikliğini reddeder. Kullanılan sentetik yönetici parolası
yenilendi, eski refresh oturumları iptal edildi. Yeni giriş gerçek tarayıcıda tekrar
doğrulandı: URL temiz kaldı ve API oturumu açıldı. Hassas query görüntüsü kaydedilmedi.

[Önce: mock modunda ses adımı](../../web/qa/screenshots/week5/before_admin_tts_mock_mode.png).
[Sonra: gerçek API işi ve oynatılmış test tonu](../../web/qa/screenshots/week5/after_admin_tts_ready.png).
İkinci görüntü Chrome'un kendi tam sayfa yakalamasıdır; görsel değiştirilmedi. Farklı
viewport/flag durumları açıkça belirtilmiştir. Video kaydetme aracı bu oturumda yoktu.
