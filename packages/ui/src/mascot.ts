/**
 * Baykuş maskot varlık kaydı — GERÇEK dosyalar (Linooks Mascot.zip, 4 PNG).
 * Web kopyası: apps/web/public/home/mascot/ · Tek kaynak: assets/mascot/
 *
 * Poz eşlemesi görseller tek tek karşılaştırılarak doğrulandı (canlı sitedeki
 * owl-wave/books/tablet/peek ile aynı çizimler). Yeni 5 poz üretilene kadar
 * en yakın mevcut poz kullanılır.
 */
export type MascotPose =
  | "main"
  | "wave"
  | "books"
  | "tablet"
  | "peek"
  | "celebrate"
  | "read"
  | "sleep"
  | "sad"
  | "search";

export const mascotFile: Record<MascotPose, string> = {
  main: "Linooks Maskot.png",
  wave: "Linooks Maskot.png",
  books: "LN_1.png",
  tablet: "Ln3.png",
  peek: "LN2.png",
  celebrate: "Linooks Maskot.png", // geçici — yeni poz üretilene kadar
  read: "Ln3.png", // geçici
  sleep: "LN2.png", // geçici
  sad: "LN2.png", // geçici
  search: "LN_1.png", // geçici
};

/** Kaynak PNG'nin piksel boyutu (en-boy oranı için). */
export const mascotSize = (pose: MascotPose): { width: number; height: number } =>
  mascotFile[pose] === "LN2.png" ? { width: 1448, height: 1086 } : { width: 1254, height: 1254 };

export const mascotPath = (pose: MascotPose): string => `/home/mascot/${mascotFile[pose]}`;

/** Ekran → önerilen poz eşlemesi (mobil şartname §2.4 ile aynı) */
export const mascotFor = {
  greeting: "wave",
  emptyState: "books",
  hint: "peek",
  reward: "celebrate",
  loading: "read",
  sleepTimer: "sleep",
  error: "sad",
  searchEmpty: "search",
} as const satisfies Record<string, MascotPose>;

/** Ücretsiz avatar dosyaları (kayıtta seçilebilir). */
export const freeAvatarFiles = ["image1.png", "image2.png", "image3.png"] as const;

/** Ücretli (Premium) avatar dosyaları — mağazada satılır. */
export const paidAvatarFiles = [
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
