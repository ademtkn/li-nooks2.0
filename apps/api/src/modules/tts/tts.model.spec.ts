import { ttsInputHash, ttsRecoveryDecision } from "./tts.model";

const pages = [
  { id: 1, position: 1, text: "Synthetic first page", audioKey: null },
  { id: 2, position: 2, text: "Synthetic second page", audioKey: "uploaded.mp3" },
];
describe("TTS snapshot identity", () => {
  it("is stable across SQL row order and does not mutate its inputs", () => {
    const before = structuredClone(pages);
    expect(ttsInputHash("en", pages)).toBe(ttsInputHash("en", [...pages].reverse()));
    expect(pages).toEqual(before);
  });
  it("changes after text, position, language or an uploaded audio changes", () => {
    const baseline = ttsInputHash("en", pages);
    for (const changed of [
      [{ ...pages[0], text: "Edited synthetic text" }, pages[1]],
      [{ ...pages[0], position: 3 }, pages[1]],
      [{ ...pages[0], audioKey: "fresh-upload.mp3" }, pages[1]],
    ])
      expect(ttsInputHash("en", changed)).not.toBe(baseline);
    expect(ttsInputHash("ru", pages)).not.toBe(baseline);
  });
});

describe("TTS recovery preserves bounded queue attempts", () => {
  const now = Date.parse("2026-12-11T10:00:00Z");
  const recent = { attempts: 1, createdAt: new Date(now - 60_000) };
  it("never resets a running or delayed job, even beyond a recovery budget", () => {
    for (const state of ["active", "waiting", "paused", "delayed", "waiting-children"])
      expect(ttsRecoveryDecision(state, { ...recent, attempts: 20 }, now)).toBe("pending");
  });
  it("reconciles terminal states without granting three more BullMQ attempts", () => {
    for (const state of ["failed", "completed"])
      expect(ttsRecoveryDecision(state, recent, now)).toBe("failed");
  });
  it("redelivers only missing recent intents within both the age and delivery limits", () => {
    expect(ttsRecoveryDecision("missing", recent, now)).toBe("redeliver");
    expect(ttsRecoveryDecision("unknown", recent, now)).toBe("redeliver");
    expect(ttsRecoveryDecision("missing", { ...recent, attempts: 10 }, now)).toBe("failed");
    expect(
      ttsRecoveryDecision("missing", { ...recent, createdAt: new Date(now - 30 * 60_000) }, now),
    ).toBe("failed");
  });
});
