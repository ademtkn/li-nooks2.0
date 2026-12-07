import { create } from "zustand";
import type { AuthUser, KidProfile } from "@linooks/contracts";

interface SessionState {
  locale: "ky" | "ru" | "en";
  user: AuthUser | null;
  kid: KidProfile | null;
  setLocale: (locale: "ky" | "ru" | "en") => void;
  setUser: (user: AuthUser | null) => void;
  setKid: (kid: KidProfile | null) => void;
  reset: () => void;
}

/**
 * Oturum durumu (kalıcılık Hafta 2'de AsyncStorage'a bağlanacak).
 */
export const useSession = create<SessionState>((set) => ({
  locale: "ky",
  user: null,
  kid: null,
  setLocale: (locale) => set({ locale }),
  setUser: (user) => set({ user }),
  setKid: (kid) => set({ kid }),
  reset: () => set({ user: null, kid: null }),
}));
