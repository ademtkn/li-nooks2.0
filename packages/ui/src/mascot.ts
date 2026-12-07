/**
 * Baykuş maskot varlık kaydı — GERÇEK dosyalar (Linooks Mascot.zip, 4 PNG).
 * Web kopyası: apps/web/public/home/mascot/ · Tek kaynak: assets/mascot/
 *
 * NOT: 4 görselden hangisinin hangi poza karşılık geldiği tasarım ekibiyle
 * kesinleştirilecektir (TODO). Şimdilik ana maskot + 3 varyant eşlenmiştir.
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
  wave: "LN_1.png", // TODO: poz eşlemesi tasarım ekibi onayına bağlı
  books: "LN2.png",
  tablet: "Ln3.png",
  peek: "LN_1.png",
  celebrate: "LN_1.png", // geçici — yeni poz üretilene kadar
  read: "LN2.png", // geçici
  sleep: "Ln3.png", // geçici
  sad: "LN2.png", // geçici
  search: "Ln3.png", // geçici
};

export const mascotPath = (pose: MascotPose): string =>
  `/home/mascot/${mascotFile[pose]}`;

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
