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

/**
 * Canlı li-nooks.com paleti (gece göğü). `brand` geriye uyumluluk için korunur;
 * web portu bu grubu kullanır. Tailwind: `text-ln-navy`, CSS: `var(--lk-navy)`.
 */
export const site = {
  skyTop: "#16257D",
  skyMid: "#24339A",
  skyBottom: "#4140B8",
  navy: "#174D73",
  navyDark: "#0F3A57",
  navyMid: "#134A6E",
  navyHover: "#1B5A86",
  blue: "#3DA4DC",
  blueDark: "#2B8FC4",
  blueBorder: "#2280B0",
  /** Beyaz metin taşıyan mavi yüzeyler için (AA, 4.9:1) */
  blueStrong: "#1F77A6",
  blueStrongDark: "#175D83",
  gold: "#FFC83D",
  goldDark: "#D99A12",
  goldBorder: "#C98A0A",
  goldHover: "#FFD35F",
  goldSoft: "#FFF6DB",
  tint: "#F1F8FD",
  line: "#DBE7EE",
  cardEdge: "#B8CED9",
  periwinkle: "#8F8CFF",
  green: "#22A06B",
  orange: "#EA792C",
  wood: "#D9A66B",
  woodLight: "#EAC494",
  woodDark: "#B98450",
} as const;
