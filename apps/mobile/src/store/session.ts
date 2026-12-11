import { type AuthUser, type KidProfile, type Locale, LoginResponse } from "@linooks/contracts";
import { create } from "zustand";
interface SessionState {
  locale: Locale;
  user: AuthUser | null;
  kid: KidProfile | null;
  accessToken: string | null;
  refreshToken: string | null;
  verified: boolean;
  epoch: number;
  classCode: string | null;
  parentVerifiedAt: number | null;
  setLocale: (locale: Locale) => void;
  setUser: (user: AuthUser | null) => void;
  setKid: (kid: KidProfile | null) => void;
  setSession: (session: LoginResponse) => void;
  setClassCode: (code: string | null) => void;
  confirmKid: (kid: KidProfile) => void;
  confirmParent: () => void;
  reset: () => void;
}
/** Tokens and PIN proof live only in process memory. Switching profiles invalidates in-flight UI. */
export const useSession = create<SessionState>((set) => ({
  locale: "en",
  user: null,
  kid: null,
  accessToken: null,
  refreshToken: null,
  verified: false,
  epoch: 0,
  classCode: null,
  parentVerifiedAt: null,
  setLocale: (locale) => set((s) => ({ locale, epoch: s.epoch + 1 })),
  setUser: (user) =>
    set((s) => ({
      user,
      kid: null,
      verified: false,
      accessToken: null,
      refreshToken: null,
      epoch: s.epoch + 1,
      parentVerifiedAt: null,
    })),
  setKid: (kid) =>
    set((s) => ({ kid, verified: false, epoch: s.epoch + 1, parentVerifiedAt: null })),
  setSession: (input) => {
    const session = LoginResponse.parse(input);
    set((s) => ({
      user: session.user,
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
      kid: null,
      verified: false,
      parentVerifiedAt: null,
      epoch: s.epoch + 1,
    }));
  },
  setClassCode: (classCode) => set({ classCode }),
  confirmKid: (kid) =>
    set((s) => ({ kid, verified: true, epoch: s.epoch + 1, parentVerifiedAt: null })),
  confirmParent: () => set({ parentVerifiedAt: Date.now() }),
  reset: () =>
    set((s) => ({
      user: null,
      kid: null,
      accessToken: null,
      refreshToken: null,
      verified: false,
      classCode: null,
      parentVerifiedAt: null,
      epoch: s.epoch + 1,
    })),
}));
