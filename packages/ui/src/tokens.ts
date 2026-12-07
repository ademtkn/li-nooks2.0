/**
 * Li-Nooks tasarım token'ları — marka renkleri (mevcut siteden korunur).
 * Sahip: Claude Code (web ekibi). Tüm uygulamalar buradan beslenir.
 */

export const brand = {
  /** Koyu marka zemini (ana tema) */
  dark: "#1B2430",
  darkDeep: "#0F1520",
  /** Marka vurgu (CTA, seçim) — Directus proje rengiyle aynı */
  accent: "#3399FF",
  /** Çocuk dostu ikinciller */
  sun: "#FFB400",
  success: "#4CD97B",
  danger: "#FF6B81",
  coin: "#9B5DE5",
  coinGold: "#FFC94D",
  /** Metin */
  textOnDark: "#FFFFFF",
  textOnLight: "#1A2430",
  /** Okuma modu */
  paper: "#FBF6EC",
  paperNight: "#14181F",
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const radius = {
  card: 16,
  pill: 999,
} as const;

/** Minimum dokunma hedefi (çocuk arayüzü) */
export const MIN_TOUCH_TARGET = 48;

/** Yaş grupları (mevcut siteden korunur) */
export const ageGroups = ["3-5", "6-8", "9-11", "12-14"] as const;
