import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { KidProfile, LoginResponse } from "@linooks/contracts";
import { useSession } from "./session";

const parentA = "00000000-0000-4000-8000-000000000001";
const parentB = "00000000-0000-4000-8000-000000000002";
const login = (id = parentA) =>
  LoginResponse.parse({
    user: { id, role: "parent", name: "Synthetic parent", email: null, locale: "en" },
    accessToken: `synthetic-access-${id}`,
    refreshToken: `synthetic-refresh-${id}`,
  });
const kid = (id: number) =>
  KidProfile.parse({
    id,
    name: `Synthetic reader ${id}`,
    avatarUrl: null,
    wallpaperUrl: null,
    birthYear: 2018,
    levelCode: "L1",
    classCode: "SYNTHETIC",
    coins: 0,
    streakDays: 0,
    createdAt: "2026-12-12T00:00:00Z",
  });
beforeEach(() => {
  useSession.getState().reset();
  useSession.getState().setLocale("en");
});
afterEach(() => useSession.getState().reset());

test("login replacement clears all old child proof and parent gate while advancing the isolation epoch", () => {
  useSession.getState().setSession(login());
  useSession.getState().confirmKid(kid(31));
  useSession.getState().confirmParent();
  const epoch = useSession.getState().epoch;
  useSession.getState().setSession(login(parentB));
  const state = useSession.getState();
  assert.equal(state.user?.id, parentB);
  assert.equal(state.accessToken, login(parentB).accessToken);
  assert.equal(state.refreshToken, login(parentB).refreshToken);
  assert.equal(state.kid, null);
  assert.equal(state.verified, false);
  assert.equal(state.parentVerifiedAt, null);
  assert.ok(state.epoch > epoch);
});
test("selecting a different child preserves parent tokens but never carries PIN proof or gate authority", () => {
  const session = login();
  useSession.getState().setSession(session);
  useSession.getState().confirmKid(kid(31));
  useSession.getState().confirmParent();
  const epoch = useSession.getState().epoch;
  useSession.getState().setKid(kid(32));
  const pending = useSession.getState();
  assert.equal(pending.kid?.id, 32);
  assert.equal(pending.verified, false);
  assert.equal(pending.parentVerifiedAt, null);
  assert.ok(pending.epoch > epoch);
  assert.equal(pending.accessToken, session.accessToken);
  assert.equal(pending.refreshToken, session.refreshToken);
  const beforeProof = pending.epoch;
  useSession.getState().confirmKid(kid(32));
  assert.equal(useSession.getState().verified, true);
  assert.ok(useSession.getState().epoch > beforeProof);
  useSession.getState().setKid(null);
  assert.equal(useSession.getState().kid, null);
  assert.equal(useSession.getState().verified, false);
});
test("reset removes account tokens, selected child, class context and gate, while preserving the chosen language", () => {
  useSession.getState().setSession(login());
  useSession.getState().setLocale("ky");
  useSession.getState().setClassCode("SYNTHETIC");
  useSession.getState().confirmKid(kid(31));
  useSession.getState().confirmParent();
  const epoch = useSession.getState().epoch;
  useSession.getState().reset();
  const state = useSession.getState();
  assert.equal(state.locale, "ky");
  assert.equal(state.user, null);
  assert.equal(state.accessToken, null);
  assert.equal(state.refreshToken, null);
  assert.equal(state.kid, null);
  assert.equal(state.verified, false);
  assert.equal(state.classCode, null);
  assert.equal(state.parentVerifiedAt, null);
  assert.ok(state.epoch > epoch);
});
test("a display-only user can never substitute for an authenticated session", () => {
  useSession.getState().setSession(login());
  useSession.getState().confirmKid(kid(31));
  const epoch = useSession.getState().epoch;
  useSession.getState().setUser(login(parentB).user);
  const state = useSession.getState();
  assert.equal(state.user?.id, parentB);
  assert.equal(state.accessToken, null);
  assert.equal(state.refreshToken, null);
  assert.equal(state.kid, null);
  assert.equal(state.verified, false);
  assert.ok(state.epoch > epoch);
});
test("malformed login data changes no existing identity or epoch", () => {
  useSession.getState().setSession(login());
  useSession.getState().confirmKid(kid(31));
  const before = useSession.getState();
  assert.throws(() =>
    useSession
      .getState()
      .setSession({ ...login(parentB), user: { ...login(parentB).user, id: "invalid" } }),
  );
  assert.equal(useSession.getState(), before);
});
test("language changes invalidate in-flight localized data without inventing a different reader", () => {
  useSession.getState().setSession(login());
  useSession.getState().confirmKid(kid(31));
  const before = useSession.getState();
  useSession.getState().setLocale("ru");
  const after = useSession.getState();
  assert.equal(after.locale, "ru");
  assert.ok(after.epoch > before.epoch);
  assert.equal(after.kid?.id, 31);
  assert.equal(after.verified, true);
  assert.equal(after.accessToken, before.accessToken);
});
test("gate authorization is ephemeral and never survives another profile selection", () => {
  useSession.getState().setSession(login());
  useSession.getState().confirmKid(kid(31));
  const earliest = Date.now();
  useSession.getState().confirmParent();
  const verifiedAt = useSession.getState().parentVerifiedAt;
  assert.ok(verifiedAt !== null && verifiedAt >= earliest && verifiedAt <= Date.now());
  useSession.getState().setKid(kid(32));
  assert.equal(useSession.getState().parentVerifiedAt, null);
  assert.equal(useSession.getState().verified, false);
  assert.equal("password" in useSession.getState(), false);
  assert.equal("pin" in useSession.getState(), false);
});
