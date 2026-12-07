/**
 * Mobil tema — packages/ui tokens.ts ile aynı değerler (tek gerçek kaynak orası).
 * Metro konfigürasyonu yapılana kadar kopya tutulur; değerler birebir aynıdır.
 */
export const colors = {
  dark: "#1B2430",
  darkDeep: "#0F1520",
  accent: "#3399FF",
  sun: "#FFB400",
  success: "#4CD97B",
  danger: "#FF6B81",
  coin: "#9B5DE5",
  coinGold: "#FFC94D",
  textOnDark: "#FFFFFF",
  textOnLight: "#1A2430",
  paper: "#FBF6EC",
  paperNight: "#14181F",
  muted: "#8A97A8",
} as const;

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;
export const radius = { card: 16, pill: 999 } as const;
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
