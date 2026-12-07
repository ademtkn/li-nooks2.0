import { brand, radius } from "@linooks/ui";
import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          dark: brand.dark,
          "dark-deep": brand.darkDeep,
          accent: brand.accent,
          sun: brand.sun,
          success: brand.success,
          danger: brand.danger,
          coin: brand.coin,
          text: brand.textOnLight,
          "on-dark": brand.textOnDark,
          paper: brand.paper,
        },
      },
      borderRadius: {
        card: `${radius.card}px`,
      },
      fontFamily: {
        sans: ["var(--font-sans)", "Segoe UI", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
