import { ConfigService } from "@nestjs/config";
import { PollyStubProvider } from "./polly-stub.provider";

describe("PollyStubProvider", () => {
  it("is disabled by default and cannot run in production even when enabled", () => {
    for (const values of [
      { NODE_ENV: "test" },
      { NODE_ENV: "production", TTS_STUB_ENABLED: true },
      { NODE_ENV: "test", TTS_STUB_ENABLED: false },
    ])
      expect(() => new PollyStubProvider(new ConfigService(values)).assertEnabled()).toThrow();
  });
  it("returns a known private MP3 test tone rather than speech or fabricated marks", async () => {
    const provider = new PollyStubProvider(
      new ConfigService({ NODE_ENV: "test", TTS_STUB_ENABLED: true }),
    );
    const first = await provider.synthesize("Synthetic page", "en");
    const second = await provider.synthesize("Different text", "ru");
    expect(first.audio).toEqual(second.audio);
    expect(first.audio.length).toBeGreaterThan(1000);
    expect(first.audio[0]).toBe(0xff);
    expect(first.audio[1] & 0xe0).toBe(0xe0);
    expect(first.durationMs).toBe(1071);
    expect(first.provider).toBe("polly-stub-test-tone");
    expect(first).not.toHaveProperty("highlightMarks");
    first.audio.fill(0);
    expect(second.audio[0]).toBe(0xff);
  });
});
