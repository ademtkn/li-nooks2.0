# @linooks/ui — Paylaşılan Tasarım Paketi (Sahip: Claude Code)

Marka token'ları, maskot kaydı ve temel React bileşenleri. `apps/web` ve `apps/admin` kullanır.

| İçe aktarma | İçerik |
|---|---|
| `@linooks/ui` | `brand`, `site`, `spacing`, `radius`, `ageGroups`, maskot kaydı (saf TS, React yok) |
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

Kural: stil değerlerini buradan al; uygulama içinde sihirli renk/kod yazma. Yalnızca ekleme yap,
mevcut dışa aktarımları kırma.
