/** Native adaptation of the read-only brand palette; no web package dependency. */
export const colors = {
  sky: "#16257D",
  skyBottom: "#4140B8",
  navy: "#174D73",
  blue: "#3DA4DC",
  surface: "#FFFFFF",
  text: "#174D73",
  line: "#DBE7EE",
  cardEdge: "#B8CED9",
  secondary: "#DDF2FF",
  shelf: "#E4BD84",
  shelfEdge: "#AB7946",
  dark: "#16257D",
  darkDeep: "#0F3A57",
  accent: "#174D73",
  sun: "#FFC83D",
  success: "#17633E",
  danger: "#A72E3D",
  coin: "#8F8CFF",
  coinGold: "#FFC83D",
  textOnDark: "#FFFFFF",
  textOnLight: "#174D73",
  paper: "#F1F8FD",
  paperNight: "#16257D",
  muted: "#49667F",
} as const;

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;
export const radius = { card: 24, input: 16, pill: 999 } as const;
export const typography = { small: 13, body: 16, lead: 20, title: 28, display: 36 } as const;
export const motion = { fast: 120, base: 180, slow: 240 } as const;
export const TABLET_BREAKPOINT = 600;
export const MIN_TOUCH_TARGET = 48;

/** Mascot dosyaları (apps/mobile/assets/mascot/). */
export const mascotFile = {
  main: "Linooks Maskot.png",
  wave: "LN_1.png",
  books: "LN2.png",
  peek: "Ln3.png",
} as const;

/** Ücretsiz / premium avatar listeleri (apps/mobile/assets/avatars/). */
export const freeAvatars = ["image1.png", "image2.png", "image3.png"] as const;
export const paidAvatars = [
  "Bee.png",
  "Cat.png",
  "Deer.png",
  "Eagle.png",
  "Hawk.png",
  "Horse.png",
  "Kurt.png",
  "Lion.png",
  "Robot.png",
  "Snow leopard.png",
  "Stork.png",
  "Turtle.png",
  "linooks.png",
] as const;
