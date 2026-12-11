import { ConfigService } from "@nestjs/config";
import { UnrecoverableError } from "bullmq";
import type { RedisService } from "../../infrastructure/redis.service";
import { TtsInputChangedError } from "./tts.model";
import type { TtsService } from "./tts.service";
import { TtsWorker } from "./tts.worker";

const data = { jobId: "00000000-0000-4000-8000-000000000123", bookId: 1 };
describe("dedicated TTS worker", () => {
  const process = jest.fn();
  const worker = new TtsWorker(
    {} as RedisService,
    { process } as unknown as TtsService,
    new ConfigService({ JOB_QUEUE_PREFIX: "tts-unit" }),
  );
  beforeEach(() => process.mockReset());
  it("dispatches only book.tts jobs and marks retry/final attempts correctly", async () => {
    process.mockResolvedValue({ status: "ready" });
    await worker.process({ name: "book.tts", data, attemptsMade: 0, opts: { attempts: 3 } });
    expect(process).toHaveBeenLastCalledWith(data.jobId, 1, false);
    await worker.process({ name: "book.tts", data, attemptsMade: 2, opts: { attempts: 3 } });
    expect(process).toHaveBeenLastCalledWith(data.jobId, 1, true);
  });
  it("rejects foreign topics and invalid payloads before domain processing", async () => {
    await expect(
      worker.process({ name: "reading.complete", data, attemptsMade: 0, opts: {} }),
    ).rejects.toBeInstanceOf(UnrecoverableError);
    await expect(
      worker.process({ name: "book.tts", data: { jobId: "invalid" }, attemptsMade: 0, opts: {} }),
    ).rejects.toBeInstanceOf(UnrecoverableError);
    expect(process).not.toHaveBeenCalled();
  });
  it("does not retry stale page snapshots while allowing infrastructure failures to retry", async () => {
    process.mockRejectedValueOnce(new TtsInputChangedError());
    await expect(
      worker.process({ name: "book.tts", data, attemptsMade: 0, opts: { attempts: 3 } }),
    ).rejects.toBeInstanceOf(UnrecoverableError);
    const outage = new Error("Synthetic media outage");
    process.mockRejectedValueOnce(outage);
    await expect(
      worker.process({ name: "book.tts", data, attemptsMade: 0, opts: { attempts: 3 } }),
    ).rejects.toBe(outage);
  });
});
