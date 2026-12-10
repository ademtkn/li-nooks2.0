/**
 * Li-Nooks v2, using the live li-nooks.com brand palette.
 * Existing names stay available to every current consumer.
 * Semantic themes are the preferred source for new adult and child surfaces.
 */

export const brand = {
  /** Koyu marka zemini (ana tema) */
  dark: "#16257D",
  darkDeep: "#0F3A57",
  /** Canlı marka altını: koyu zeminde CTA ve seçim. */
  accent: "#FFC83D",
  /** Çocuk dostu ikinciller */
  sun: "#FFC83D",
  success: "#22A06B",
  danger: "#EA792C",
  coin: "#8F8CFF",
  coinGold: "#FFC83D",
  /** Metin */
  textOnDark: "#FFFFFF",
  textOnLight: "#174D73",
  /** Okuma modu */
  paper: "#F1F8FD",
  paperNight: "#16257D",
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
 * Canlı kaynak: https://li-nooks.com/_next/static/css/3d53eb15a98873af.css
 * Gece göğü paleti. `brand` geriye uyumluluk için korunur;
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
  blueHover: "#4CB0E6",
  /** Legacy aliases for blue controls that need to carry white text. */
  blueStrong: "#174D73",
  blueStrongDark: "#134A6E",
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
  /** Legacy names retained; decorative wooden shelves are retired. */
  wood: "#DBE7EE",
  woodLight: "#F1F8FD",
  woodDark: "#B8CED9",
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
  soft: "0 8px 28px rgba(15, 58, 87, 0.08)",
  raised: "0 16px 48px rgba(15, 58, 87, 0.14)",
  modal: "0 24px 80px rgba(15, 58, 87, 0.3)",
} as const;

export const semanticThemes = {
  dark: {
    bg: "#16257D",
    surface: "#174D73",
    surfaceRaised: "#1B5A86",
    surfaceMuted: "#134A6E",
    text: "#FFFFFF",
    muted: "#DBE7EE",
    border: "#2280B0",
    controlBorder: "#3DA4DC",
    accent: "#FFC83D",
    accentHover: "#FFD35F",
    onAccent: "#0F3A57",
    highlight: "#FFC83D",
    onHighlight: "#0F3A57",
    focus: "#FFC83D",
    // Status text must stay legible on navy; site.green/orange are decorative hues.
    success: "#DBE7EE",
    danger: "#FFC83D",
    onDanger: "#0F3A57",
    warning: "#FFC83D",
    info: "#DBE7EE",
  },
  light: {
    bg: "#F1F8FD",
    surface: "#FFFFFF",
    surfaceRaised: "#F1F8FD",
    surfaceMuted: "#F1F8FD",
    text: "#174D73",
    muted: "#134A6E",
    border: "#DBE7EE",
    controlBorder: "#174D73",
    accent: "#174D73",
    accentHover: "#1B5A86",
    onAccent: "#FFFFFF",
    highlight: "#FFC83D",
    onHighlight: "#0F3A57",
    focus: "#174D73",
    success: "#174D73",
    danger: "#0F3A57",
    onDanger: "#FFFFFF",
    warning: "#134A6E",
    info: "#174D73",
  },
} as const;

export type ThemeName = keyof typeof semanticThemes;
