import type { KidRecord } from "../../database/schema";
import type { AuthPrincipal } from "../auth/auth.service";

/** Synthetic test-only identities. Never import this file from application code. */
export const testParent: AuthPrincipal = {
  user: {
    id: "00000000-0000-4000-8000-000000000001",
    role: "parent",
    name: "Synthetic Parent",
    email: null,
    locale: "en",
  },
  sessionId: "00000000-0000-4000-8000-000000000002",
  expiresAt: "2099-01-01T00:00:00.000Z",
};
export const testKid: KidRecord = {
  id: 1,
  parentId: testParent.user.id,
  name: "Synthetic Reader",
  birthYear: 2020,
  avatarId: null,
  wallpaperId: null,
  levelId: 1,
  classCode: null,
  pinHash: "$argon2id$synthetic-unit-test-hash",
  coinsBalance: 0,
  status: "active",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
};
