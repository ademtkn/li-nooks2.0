/**
 * Li-Nooks v2. Existing names stay available to every current consumer.
 * Semantic themes are the preferred source for new adult and child surfaces.
 */

export const brand = {
  /** Koyu marka zemini (ana tema) */
  dark: "#10182b",
  darkDeep: "#0b1220",
  /** Marka vurgu (CTA, seçim) — Directus proje rengiyle aynı */
  accent: "#65d6c2",
  /** Çocuk dostu ikinciller */
  sun: "#ffca58",
  success: "#65d6c2",
  danger: "#ff8b9f",
  coin: "#ae9cf4",
  coinGold: "#ffca58",
  /** Metin */
  textOnDark: "#FFFFFF",
  textOnLight: "#10182b",
  /** Okuma modu */
  paper: "#f5f6fa",
  paperNight: "#10182b",
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
  section: 80,
} as const;

export const radius = {
  card: 20,
  pill: 999,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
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
  skyTop: "#10182b",
  skyMid: "#131e33",
  skyBottom: "#172238",
  navy: "#10182b",
  navyDark: "#0b1220",
  navyMid: "#172238",
  navyHover: "#24344d",
  blue: "#65d6c2",
  blueDark: "#35b9a1",
  blueBorder: "#2b9d8a",
  /** Teal with enough contrast to carry white text on legacy light buttons. */
  blueStrong: "#0b7567",
  blueStrongDark: "#085d53",
  gold: "#ffca58",
  goldDark: "#e8ae32",
  goldBorder: "#daa12b",
  goldHover: "#ffd779",
  goldSoft: "#fff3d1",
  tint: "#f5f6fa",
  line: "#dce2eb",
  cardEdge: "#ced8e6",
  periwinkle: "#aa9be8",
  green: "#087c62",
  orange: "#cf6d36",
  /** Legacy names retained; decorative wooden shelves are retired. */
  wood: "#dce2eb",
  woodLight: "#edf1f7",
  woodDark: "#c7d1e0",
} as const;

export const typography = {
  family: 'var(--font-brand), "Inter", ui-sans-serif, system-ui, sans-serif',
  size: { xs: 12, sm: 14, body: 16, lead: 20, title: 24, heading: 32, display: 48, hero: 72 },
  weight: { regular: 400, medium: 500, semibold: 600, bold: 700, heavy: 800 },
  lineHeight: { display: 1.08, heading: 1.2, body: 1.6 },
} as const;

export const motion = {
  fast: 120,
  base: 180,
  slow: 240,
  easing: "cubic-bezier(0.2, 0, 0, 1)",
} as const;

export const shadows = {
  soft: "0 8px 28px rgba(8, 16, 32, 0.08)",
  raised: "0 16px 48px rgba(8, 16, 32, 0.14)",
  modal: "0 24px 80px rgba(0, 0, 0, 0.3)",
} as const;

export const semanticThemes = {
  dark: {
    bg: "#10182b",
    surface: "#172238",
    surfaceRaised: "#202e47",
    surfaceMuted: "#141e32",
    text: "#f5f7fc",
    muted: "#afbcd2",
    border: "#34445e",
    controlBorder: "#7184a3",
    accent: "#65d6c2",
    accentHover: "#8ce3d4",
    onAccent: "#10182b",
    highlight: "#ffca58",
    onHighlight: "#10182b",
    focus: "#65d6c2",
    success: "#78ddbd",
    danger: "#ff8b9f",
    onDanger: "#10182b",
    warning: "#ffca58",
    info: "#9bbdff",
  },
  light: {
    bg: "#f5f6fa",
    surface: "#ffffff",
    surfaceRaised: "#ffffff",
    surfaceMuted: "#edf1f7",
    text: "#10182b",
    muted: "#516079",
    border: "#d4dce8",
    controlBorder: "#7b879a",
    accent: "#0b7567",
    accentHover: "#085d53",
    onAccent: "#ffffff",
    highlight: "#ffca58",
    onHighlight: "#10182b",
    focus: "#0b7567",
    success: "#087354",
    danger: "#b82542",
    onDanger: "#ffffff",
    warning: "#865500",
    info: "#285db2",
  },
} as const;

export type ThemeName = keyof typeof semanticThemes;
