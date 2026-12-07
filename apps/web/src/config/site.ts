/**
 * Dış bağlantılar tek noktada. `null` = bağlantı kapalı (rozet "Yakında" gösterir).
 *
 * Canlı li-nooks.com bu rozetleri ve sosyal hesapları ESKİ Fêri ürününe bağlıyor:
 *   appStore   https://apps.apple.com/us/app/f%C3%AAri-stories-reading/id6446984874
 *   googlePlay https://play.google.com/store/apps/details?id=com.ferikids.app
 *   facebook   https://www.facebook.com/profile.php?id=61579850433936
 *   instagram  https://www.instagram.com/ferikids.app
 *   youtube    https://www.youtube.com/@feri-kids
 * docs/07 Li-Nooks'u ayrı ürün sayıyor; açılıp açılmayacağı insan sahibinin kararı.
 * Çocuk alanında (/kid/*) hiçbir zaman dış bağlantı gösterilmez.
 */
export const siteConfig: {
  contactEmail: string;
  stores: { appStore: string | null; googlePlay: string | null };
  social: { facebook: string | null; instagram: string | null; youtube: string | null };
} = {
  contactEmail: "hi@li-nooks.com",
  stores: { appStore: null, googlePlay: null },
  social: { facebook: null, instagram: null, youtube: null },
};
