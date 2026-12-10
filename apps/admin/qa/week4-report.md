# Hafta 4 — gerçek mağaza CRUD QA

10 Aralık 2026. Yalnız sentetik hesap ve kayıtlar kullanıldı; giriş bilgileri ve tokenlar kanıta alınmadı.

- 3 ücretsiz + 13 ücretli özgün avatar; GET/POST/PATCH/DELETE gerçek API'ye bağlı.
- [Gerçek production proxy HTTP turu](week4-proxy-results.json): dokuz kontrol geçti. Giriş cevabında JWT yok; HttpOnly çerez; oluşturma 201; güncelleme 200; arşiv 204; yeniden okumada pasif durum; çıkış 204; gerçek upstream token iptali 401.
- Boş DELETE isteğine JSON Content-Type eklenmesi Fastify400 üretiyordu. Header/gövde yalnız PATCH'te gönderilecek şekilde düzeltildi; gerçek HTTP tekrar turu geçti.
- Sentetik proxy test kayıtları arşivleme doğrulamasından sonra yalnız kendi kimlikleriyle yerel test DB'sinden temizlendi. 16 özgün katalog kaydı korundu.
- Book Studio bileşeni değiştirilmedi. Kütüphane kaydı, filtre, yeniden yükleme ve sihirbazdan yeniden açma testleri eklendi.
- API modu/store oturumu diğer admin ekranlarının yerel demo olduğunu açıkça belirtir.

[Önce mağaza görüntüsü](screenshots/week4/before_store.png) eski izole production sürümünden native Chrome ile alındı. O sürümün asset kökü bulunamadığından görseller404'tü; bu, yeni gerçek API medya servisiyle aynı test değildir. Yeni ortak çalışma dizinindeki yerel görsel rotasının16PNG'yi servis ettiği testlidir.

Son after görüntüsü ve tarayıcıda tamamlanmış CRUD turu, `cgWindowNotFound` ve browser access host hataları nedeniyle henüz yok. HTTP/Node testleri tarayıcı etkileşim testi olarak sunulmaz. Son sürümde **30/30 admin testi**, typecheck ve API modu production build geçti. İki eşzamanlı expired-access isteği aynı yenilenmiş API oturumunu aldı; gerçek HTTP kanıtında iki yanıt da200, aynı yeni cookie çifti ve çıkış sonrası upstream401 doğrulandı. Yenileme paylaşımı tek Next süreciyle sınırlıdır.
