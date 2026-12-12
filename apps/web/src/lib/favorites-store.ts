import { type FavoriteMap, favoritesOf, parseFavorites, toggleFavorite } from "./student-logic";

/**
 * Favorites have no contract type or endpoint yet (docs/09), so they stay on this device, keyed by
 * the child's profile. Never read on the server; the snapshot is stable until storage changes.
 */
const STORAGE_KEY = "linooks.favorites.v1";
const EMPTY: FavoriteMap = {};
let cache: { raw: string | null; map: FavoriteMap } | null = null;
const listeners = new Set<() => void>();

function read(): FavoriteMap {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    // Storage can be blocked (private mode); keep whatever this tab already holds.
    return cache?.map ?? EMPTY;
  }
  if (!cache || cache.raw !== raw) cache = { raw, map: parseFavorites(raw) };
  return cache.map;
}

export const favoriteStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    window.addEventListener("storage", listener);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", listener);
    };
  },
  getSnapshot: read,
  getServerSnapshot: () => EMPTY,
  toggle(profile: string, bookId: number) {
    const map = toggleFavorite(read(), profile, bookId);
    const raw = JSON.stringify(map);
    cache = { raw, map };
    try {
      window.localStorage.setItem(STORAGE_KEY, raw);
    } catch {
      // Not persisted, but the toggle still works for this visit.
    }
    for (const listener of listeners) listener();
  },
};

export const favoriteIds = favoritesOf;
