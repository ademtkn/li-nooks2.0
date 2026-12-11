import { createHash } from "node:crypto";
import { ExportJob, Id, Uuid } from "@linooks/contracts";

export const TTS_QUEUE_NAME = "book-tts";
export const TTS_TOPIC = "book.tts";
export const TtsQueuePayload = ExportJob.pick({ jobId: true }).extend({ jobId: Uuid, bookId: Id });
export type TtsQueuePayload = ReturnType<typeof TtsQueuePayload.parse>;
export type TtsPageSnapshot = {
  id: number;
  position: number;
  text: string | null;
  audioKey: string | null;
};
/** Stable content/audio identity prevents a queued stub from overwriting later page uploads. */
export function ttsInputHash(language: string, pages: readonly TtsPageSnapshot[]) {
  return createHash("sha256")
    .update(
      JSON.stringify({
        language,
        pages: [...pages]
          .sort((a, b) => a.position - b.position)
          .map((page) => ({
            id: page.id,
            position: page.position,
            text: page.text,
            audioKey: page.audioKey,
          })),
      }),
    )
    .digest("hex");
}
export class TtsInputChangedError extends Error {
  constructor() {
    super("Book pages changed before the TTS stub completed");
  }
}

/** Missing Redis deliveries are recoverable; terminal jobs never receive a fresh retry budget. */
export function ttsRecoveryDecision(
  state: string,
  intent: { attempts: number; createdAt: Date },
  now = Date.now(),
): "pending" | "failed" | "redeliver" {
  if (state === "failed" || state === "completed") return "failed";
  if (state !== "missing" && state !== "unknown") return "pending";
  return intent.attempts >= 10 || now - intent.createdAt.getTime() >= 30 * 60_000
    ? "failed"
    : "redeliver";
}
