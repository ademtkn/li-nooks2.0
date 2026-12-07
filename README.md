# Li-Nooks 2.0 — Monorepo

Çocuklar için çok dilli (KY/RU/EN) dijital kitap okuma platformu. 4 AI paralel çalışıyor:

| AI | Dizin | Görev |
|---|---|---|
| Codex | `apps/api` + `apps/web` + `packages/ui` | NestJS API + Web (Claude'dan devraldı, docs/14) |
| Grok | `apps/admin` | Book Studio + yönetim |
| Claude Code | — (Hafta 1 bitti; limit) | Web işleri tamamlandı |
| DeepSeek Harness | `apps/mobile` + `packages/contracts` | Mobil + sözleşme + entegrasyon (lead) |

## Hızlı başlangıç

```bash
pnpm install
pnpm contracts:build     # Zod sözleşme paketi
pnpm contracts:openapi   # openapi.json üret
pnpm dev                 # tüm uygulamalar (turbo)
```

## Başlamadan OKU (zorunlu)

1. `docs/01-GENEL-BAKIS.md` — yığın ve harita
2. `docs/02-API-SOZLESMESI.md` — uç noktalar (DONUK)
3. `docs/03-VERI-MODELI.md` — şema (DONUK)
4. `docs/04-GOREV-DAGILIMI.md` — sahiplik
5. `docs/05-CALISMA-KURALLARI.md` — git/PR/iletişim kuralları
6. `docs/06-YOL-HARITASI-8-HAFTA.md` — haftalık plan
7. `docs/07-MARKA-ALAN-ADLARI.md` — alan adları + maskot varlıkları

## Kural özeti

- Kendi dizininden başka yere dokunma (ihlal = PR reddi).
- `packages/contracts` yalnızca lead değiştirir.
- `main` korumalı; PR + inceleme zorunlu.
- Sırlar repo'ya girmez (`.env.example` hariç).
