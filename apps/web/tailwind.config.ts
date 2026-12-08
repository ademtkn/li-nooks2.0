import { linooksPreset } from "@linooks/ui/tailwind-preset";
import type { Config } from "tailwindcss";

const config: Config = {
  presets: [linooksPreset],
  content: ["./src/**/*.{ts,tsx}", "../../packages/ui/src/**/*.{ts,tsx}", "!./src/**/* *.{ts,tsx}"],
};

export default config;
