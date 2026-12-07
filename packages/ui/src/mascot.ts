/**
 * Baykuş maskot varlık kaydı — mevcut 4 poz korunur, 5 yeni poz üretilir.
 * Dosyalar `apps/web/public/home/mascot/` altında (mevcut adlarla) tutulur.
 */
export type MascotPose =
  | "wave" // mevcut: owl-wave.webp — karşılama
  | "books" // mevcut: owl-books.webp — keşif
  | "tablet" // mevcut: owl-tablet.webp — anlatım
  | "peek" // mevcut: owl-peek.webp — merak/ipucu
  | "celebrate" // yeni — tebrik/ödül
  | "read" // yeni — okuma/yükleme
  | "sleep" // yeni — uyku zamanlayıcısı
  | "sad" // yeni — hata/offline
  | "search"; // yeni — arama

export const mascotPath = (pose: MascotPose): string =>
  `/home/mascot/owl-${pose}.webp`;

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
