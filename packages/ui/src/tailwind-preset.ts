/**
 * tokens.ts → Tailwind (v3) köprüsü. Renk/ölçü değeri yalnızca tokens.ts'te yaşar.
 * Kullanım: `presets: [linooksPreset]` + `content` içine `packages/ui/src`.
 */
import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";
import {
  MIN_TOUCH_TARGET,
  brand,
  motion,
  radius,
  semanticThemes,
  shadows,
  site,
  spacing,
  typography,
} from "./tokens";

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
      colors: {
        ln: palette(site),
        brand: palette(brand),
        ui: Object.fromEntries(
          Object.keys(semanticThemes.dark).map((name) => [kebab(name), `var(--lk-${kebab(name)})`]),
        ),
      },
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
        display: ["var(--font-brand)", "Inter", "system-ui", "sans-serif"],
      },
      boxShadow: shadows,
      transitionDuration: {
        fast: `${motion.fast}ms`,
        base: `${motion.base}ms`,
        slow: `${motion.slow}ms`,
      },
    },
  },
  plugins: [
    plugin(({ addBase }) => {
      const themeVariables = (theme: typeof semanticThemes.dark | typeof semanticThemes.light) =>
        Object.fromEntries(
          Object.entries(theme).map(([name, value]) => [`--lk-${kebab(name)}`, value]),
        );
      addBase({
        ":root": {
          ...cssVariables,
          ...themeVariables(semanticThemes.dark),
          "--lk-font": typography.family,
          "--lk-radius-card": `${radius.card}px`,
          "--lk-radius-control": `${radius.sm}px`,
          "--lk-shadow-soft": shadows.soft,
          "--lk-shadow-raised": shadows.raised,
          "--lk-shadow-modal": shadows.modal,
          "--lk-motion-fast": `${motion.fast}ms`,
          "--lk-motion-base": `${motion.base}ms`,
          "--lk-motion-slow": `${motion.slow}ms`,
          "--lk-ease": motion.easing,
        },
        '[data-theme="dark"]': themeVariables(semanticThemes.dark),
        '[data-theme="light"], .ln-light, .lk-light': themeVariables(semanticThemes.light),
      });
    }),
  ],
} satisfies Partial<Config>;
