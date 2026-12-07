# Hafta 1 — lead'e aktarılacak sorular

Yazma sahipliği yalnız `apps/api` olduğu için bu notlar `docs/09-SORULAR.md` yerine burada tutulur.
Lead uygun maddeleri ortak soru dosyasına aktarabilir.

1. Kök `docker-compose.dev.yml` talebi kesin dizin sınırıyla çelişiyor. Çalışan dosya
   `apps/api/docker-compose.dev.yml` altında hazır; köke taşımayı lead yapmalı.
2. `AuthUser.name` zorunlu ancak `users` tablosunda ad yok. Profil tabloları gelene kadar
   cevap `name = username` kullanır. `schoolId`, `avatarUrl` ve `SessionResponse.kids`
   opsiyonel alanları Hafta 1'de gönderilmez. Profil birleştirmesi için lead kararı gerekir.
3. Contracts ESM çıktısındaki uzantısız importlar Node.js'de doğrudan yüklenemiyor.
   API build'i contracts paketini Webpack ile kendi çıktısına dahil eder; testler kaynak
   paketi kullanır. Ortak paket çıktısının Node uyumluluğunu lead düzeltmeli.
4. `/auth/logout` için sözleşme body/response şeması içermiyor; bearer oturumunu iptal edip
   `204 No Content` döner. `/health` yanıtı dokümandaki `{ status: "ok" }` biçimindedir;
   contracts paketinde bu uç için şema bulunmuyor.
5. `users.status` için ortak `ActiveStatus` (`active|inactive`) kullanıldı. İlk migration
   donuk alanları korur; auth oturumları ve audit için belgelenen ek tabloları da kurar.
6. API'ye doğrudan runtime/test bağımlılıkları eklendi. Kök lockfile sahiplik sınırı
   nedeniyle değiştirilmedi; lead ortak `pnpm install` ile lockfile'ı eşitlemeli.
7. Başlangıçta Git remote tanımlı değil. Push ve PR için hedef depo URL'si gerekli.
8. API Biome yapılandırması Nest parametre decorator sözdizimini etkinleştirir. Biome 1.x
   kullanılan kök CI, API denetimini `biome check --config-path=apps/api apps/api` ile
   çalıştırmalı veya kök parser ayarını lead güncellemelidir. API'ye ait denetim temizdir;
   monorepo CI ve ortak lockfile güncellemesi lead kapsamındadır.
