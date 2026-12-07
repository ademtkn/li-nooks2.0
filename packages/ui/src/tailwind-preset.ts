/**
 * tokens.ts → Tailwind (v3) köprüsü. Renk/ölçü değeri yalnızca tokens.ts'te yaşar.
 * Kullanım: `presets: [linooksPreset]` + `content` içine `packages/ui/src`.
 */
import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";
import { MIN_TOUCH_TARGET, brand, radius, site, spacing } from "./tokens";

const kebab = (name: string): string => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

const palette = <T extends Record<string, string>>(group: T): Record<string, string> =>
  Object.fromEntries(Object.entries(group).map(([name, value]) => [kebab(name), value]));

/** `styles.css` içindeki `lk-*` sınıflarının okuduğu CSS değişkenleri. */
const cssVariables = Object.fromEntries(
  Object.entries(palette(site)).map(([name, value]) => [`--lk-${name}`, value]),
);

export const linooksPreset = {
  theme: {
    extend: {
      colors: { ln: palette(site), brand: palette(brand) },
      borderRadius: {
        card: `${radius.card}px`,
        pill: `${radius.pill}px`,
      },
      spacing: Object.fromEntries(
        Object.entries(spacing).map(([name, value]) => [`ln-${name}`, `${value}px`]),
      ),
      minHeight: { touch: `${MIN_TOUCH_TARGET}px` },
      minWidth: { touch: `${MIN_TOUCH_TARGET}px` },
      fontFamily: {
        brand: ["var(--font-brand)", "Nunito", "ui-rounded", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [
    plugin(({ addBase }) => {
      addBase({ ":root": cssVariables });
    }),
  ],
} satisfies Partial<Config>;
