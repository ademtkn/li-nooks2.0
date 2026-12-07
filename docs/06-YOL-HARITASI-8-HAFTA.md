# 06 — 8 Haftalık Yol Haritası (2 ay)

Hedef: **MVP + rakip paritesinde çekirdek** — mağaza adayı uygulama + çalışan admin/web.

| Hafta | Codex (API) | Grok (Admin) | Claude (Web) | DeepSeek (Mobil + Lead) |
|---|---|---|---|---|
| **1** | Ortam + migration iskeleti + auth (login/refresh/me) | Admin shell + giriş + menü | Ana site mevcut tasarımın portu (stil+maskot) | Sözleşme donması ✓, Expo kurulumu, tema/design tokens, onboarding ekranları |
| **2** | books/pages uçları + imzalı URL'ler + S3 | Book Studio: adım 1-2 (bilgi + sayfa yükleme/sıralama) | Öğrenci web: giriş + anasayfa (mock) | Okuyucu çekirdeği (sayfa çevirme, ses oynatma) |
| **3** | reading logs + kids/stats | Book Studio: adım 3 (ses + TTS kuyruğu) | Öğrenci web okuyucu + quiz ekranları | Anasayfa + keşfet + kitap detay (mock → API) |
| **4** | quizzes (değerlendirme + ödül) | Book Studio: adım 4-5 (quiz builder + yayınla) | Veli web yok — öğretmen girişi + sınıf listesi | Quiz akışı + coin/rozet animasyonları |
| **5** | gamification (coin, mağaza, rozet, liderlik) | Araçlar (dil/seviye/yazar/kategori) + kurum ekranları | Öğretmen paneli: öğrenci yönetimi + ödev | Mağaza + profil + mesajlar + offline |
| **6** | assignments + messages + reports | Planlar/kuponlar + wallet + rapor ekranları | Kurum paneli + rapor sayfaları | Veli alanı (profiller, PIN, takip) + ses kaydı akışı |
| **7** | subscriptions (mock) + webhook iskeleti + güvenlik sertleştirme | Ödeme ekranları (arayüz, mock) + son rötuş | Gizlilik/şartlar sayfaları + i18n (KY/RU/EN) + responsive | Tablet uyarlamaları + erişilebilirlik + e2e testler |
| **8** | Yük testi + audit + düzeltmeler | UAT düzeltmeleri | UAT düzeltmeleri + SEO | Entegrasyon + mağaza sürüm adayları (iOS/Android) + veri taşıma |

## Haftalık kilometre taşları

- **H1 sonu:** 4 uygulama da ayağa kalkıyor, giriş çalışıyor (uçtan uca dikey dilim).
- **H3 sonu:** İçerik ekibi kitap yükleyebiliyor; çocuk web'de 1 kitabı okuyup quiz çözüyor.
- **H5 sonu:** Mobilde uçtan uca: oku → quiz → coin → mağaza.
- **H7 sonu:** Öğretmen/kurum panelleri tam; ödeme test modunda çalışıyor.
- **H8 sonu:** MVP donuyor; mağaza adayları hazır.

## Kapsam dışı (2 aya sığmayan — sonraya)

AI okuma koçu, 300+ kitap içerik üretimi, video bölümü derinliği, devlet iş birlikleri,
**FinansLine gerçek ödeme bağlantısı (MVP sonrası — Bakai Bank uzlaşması)**.
Bunlar MVP sonrası backlog'a taşınır (`docs/10-BACKLOG.md`).
