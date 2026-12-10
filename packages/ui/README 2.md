# @linooks/ui — Paylaşılan Tasarım Paketi (Sahip: Codex)

Marka token'ları, maskot kaydı ve temel React bileşenleri. `apps/web` ve `apps/admin` kullanır.
Claude Code'un Hafta 1 çıktıları web ile birlikte Codex'e devredildi
(`docs/04-GOREV-DAGILIMI.md`). Hafta 2'de giriş/Free önizlemesi, çocuk kütüphanesi, kitap ayrıntısı,
okuyucu ve yetişkin panelleri bu ortak bileşenlerle genişletilir. Uygulama iş akışları `apps/web`
içinde, tekrar kullanılabilen marka öğeleri bu pakette kalır.

| İçe aktarma | İçerik |
|---|---|
| `@linooks/ui` | `brand`, `site`, `spacing`, `radius`, `ageGroups`, maskot ve avatar dosya kaydı (saf TS, React yok) |
| `@linooks/ui/components` | `Button`, `Card*`, `Mascot`, `cn` |
| `@linooks/ui/tailwind-preset` | `linooksPreset` (tokens.ts → Tailwind v3) |
| `@linooks/ui/styles.css` | `lk-*` marka sınıfları (preset ile birlikte kullanın) |

## Kurulum (Next.js)

```ts
// next.config.ts
transpilePackages: ["@linooks/ui"]

// tailwind.config.ts
presets: [linooksPreset],
content: ["./src/**/*.{ts,tsx}", "../../packages/ui/src/**/*.{ts,tsx}"]

// kök layout — sıra önemli
import "@linooks/ui/styles.css";
import "./globals.css";
```

## Maskot

```tsx
<Mascot pose="books" width={224} />            // <img>
<Mascot as={Image} pose="wave" width={480} />  // next/image
```

PNG'ler tüketen uygulamanın `public/home/mascot/` klasöründe olmalıdır; değilse `baseUrl` verin.
`celebrate/read/sleep/sad/search` pozları henüz çizilmedi, en yakın mevcut poza düşer.
`freeAvatarFiles` ve `paidAvatarFiles` kaynak dosya adlarını listeler; kayıtların bulunması,
tüketen uygulamada avatar seçimi veya Premium erişiminin uygulanmış olduğu anlamına gelmez.

## Kurulum ve doğrulama

Standart monorepo kurulumu `pnpm install && pnpm contracts:build` ile yapılır.
Paketin tip kontrolü: `pnpm --filter @linooks/ui typecheck`.
Web akışlarının ve çevirilerin testleri `pnpm --filter @linooks/web test` ile çalışır.
Web'in `.tooling/` klasörü yalnızca geçici yerel QA araçları içindir; bu paketin kurulumuna veya
çalışma zamanına dahil değildir.

Devir bulguları [web QA notlarında](../../apps/web/qa/bugs.md), ekran görüntüleri
[web QA kanıtlarında](../../apps/web/qa/screenshots/) tutulur. Paylaşılan `docs/` dosyaları bu
kapsamda değiştirilmez.

Kural: stil değerlerini buradan al; uygulama içinde sihirli renk/kod yazma. Yalnızca ekleme yap,
mevcut dışa aktarımları kırma.
