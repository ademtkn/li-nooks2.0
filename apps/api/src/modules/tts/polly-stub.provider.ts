import type { Locale } from "@linooks/contracts";
import { ConflictException, Inject, Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { POLLY_STUB_DURATION_MS, POLLY_STUB_TONE_BASE64 } from "./polly-stub-tone";

/** Development-only pipeline fixture. It intentionally does not synthesize narration. */
@Injectable()
export class PollyStubProvider {
  constructor(@Inject(ConfigService) private readonly config: ConfigService) {}
  assertEnabled(): void {
    const enabled = this.config.get<boolean | string>("TTS_STUB_ENABLED");
    if (
      (enabled !== true && enabled !== "true") ||
      this.config.get<string>("NODE_ENV") === "production"
    ) {
      throw new ConflictException("Polly test-tone stub is disabled");
    }
  }
  async synthesize(text: string, _language: Locale) {
    this.assertEnabled();
    if (!text.trim()) throw new ConflictException("The test-tone stub requires nonempty page text");
    return {
      audio: Buffer.from(POLLY_STUB_TONE_BASE64, "base64"),
      durationMs: POLLY_STUB_DURATION_MS,
      provider: "polly-stub-test-tone" as const,
    };
  }
}
