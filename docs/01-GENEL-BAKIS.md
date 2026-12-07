# 01 — Genel Bakış

## Ürün
Li-Nooks 2.0: çocuklar için çok dilli (KY/RU/EN) dijital kitap okuma platformu.
Roller: çocuk (mobil+web), veli, öğretmen, kurum, admin.

## Teknoloji (2026, modern ve yalın — eski/ağır katman yok)

| Katman | Teknoloji | Dizin |
|---|---|---|
| Ortak sözleşme | TypeScript + Zod (+ otomatik OpenAPI) | `packages/contracts` |
| Backend API | NestJS (Fastify) + Drizzle ORM + PostgreSQL + Redis | `apps/api` |
| Web | Next.js + Tailwind + shadcn/ui (mevcut site tasarımı korunur) | `apps/web` |
| Admin | Next.js + shadcn/ui (Book Studio vb.) | `apps/admin` |
| Mobil | Expo / React Native (iOS + Android + tablet) | `apps/mobile` |
| Paylaşılan UI | Maskot, butonlar, tasarım token'ları | `packages/ui` |
| Monorepo | pnpm workspaces + Turborepo + Biome | kök |

> Not: Mobil **kararı verildi: Expo / React Native** (tek dil avantajı — `docs/09`).
> `packages/contracts` dil bağımsızdır; ileride Flutter'a dönülse bile sözleşme değişmez.

## Alan adları ve ortamlar

- Üretim web: `https://www.li-nooks.com` + `https://www.li-nooks.kg` (aynı Next.js uygulaması)
- Üretim API: `https://api.li-nooks.com` (ana) + `https://api.li-nooks.kg` (takma ad)
- Üretim admin: `https://admin.li-nooks.kg`
- Ortamlar: `local` → `staging` → `prod` (her ortam ayrı DB/S3/anahtar)

## Monorepo haritası

```
Li-Nooks/
├── apps/
│   ├── api/        # Codex        — NestJS API
│   ├── web/        # Claude Code  — ana site + öğrenci web + öğretmen + kurum
│   ├── admin/      # Grok         — Book Studio ve yönetim panelleri
│   └── mobile/     # DeepSeek     — Expo iOS/Android uygulaması
├── packages/
│   ├── contracts/  # DeepSeek (lead) — Zod şemaları (TEK GERÇEK KAYNAK)
│   └── ui/         # Claude Code — paylaşılan bileşenler + tasarım token'ları
├── docs/           # Sözleşme ve kurallar (bu dizin)
└── planlama/       # Önceki planlama dokümanları (arşiv)
```

## İlk kurulum

```bash
pnpm install          # bağımlılıklar
pnpm contracts:build  # sözleşme paketini derle
pnpm contracts:openapi# openapi.json üret
pnpm dev              # turbo ile tüm uygulamalar
```
