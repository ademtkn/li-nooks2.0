import type { DatabaseService } from "../database/database.service";
import { JobsService } from "./jobs.service";
import type { QueueService } from "./queue.service";

function fixture() {
  const row = {
    id: "00000000-0000-4000-8000-000000000401",
    topic: "reading.reward",
    payload: { logId: 1, kidId: 1 },
    deliveredAt: null as Date | null,
    attempts: 0,
    lastError: null as string | null,
  };
  const state = { failNextCommit: false };
  const add = jest.fn().mockResolvedValue({ id: `outbox-${row.id}` });
  const ttsAdd = jest.fn().mockResolvedValue({ id: `outbox-${row.id}` });
  const update = jest.fn(() => ({
    set: (values: { deliveredAt?: Date; lastError: string | null }) => ({
      where: async () => {
        row.attempts += 1;
        row.lastError = values.lastError;
        if (values.deliveredAt) row.deliveredAt = values.deliveredAt;
      },
    }),
  }));
  const locked = jest.fn(async () => (row.deliveredAt ? [] : [row]));
  const select = () => ({
    from: () => ({ where: () => ({ orderBy: () => ({ limit: () => ({ for: locked }) }) }) }),
  });
  const tx = { select, update };
  const transaction = jest.fn(async (run: (executor: typeof tx) => Promise<number>) => {
    const before = { ...row };
    const delivered = await run(tx);
    if (state.failNextCommit) {
      state.failNextCommit = false;
      Object.assign(row, before);
      throw new Error("Synthetic database commit failure");
    }
    return delivered;
  });
  const service = new JobsService(
    { db: { transaction } } as unknown as DatabaseService,
    { queue: { add }, ttsQueue: { add: ttsAdd } } as unknown as QueueService,
  );
  return { row, state, add, ttsAdd, update, locked, transaction, service };
}

describe("JobsService durable delivery", () => {
  it("routes TTS work to its dedicated worker queue without sending it to reward workers", async () => {
    const { service, row, add, ttsAdd } = fixture();
    row.topic = "book.tts";
    await expect(service.dispatchOnce()).resolves.toBe(1);
    expect(ttsAdd).toHaveBeenCalledWith(
      "book.tts",
      row.payload,
      expect.objectContaining({ jobId: `outbox-${row.id}` }),
    );
    expect(add).not.toHaveBeenCalled();
  });
  it("keeps failed queue delivery undelivered and retains a safe retry marker", async () => {
    const { service, add, row, locked } = fixture();
    add.mockRejectedValueOnce(new Error("redis://synthetic-secret@unavailable.invalid"));
    await expect(service.dispatchOnce()).resolves.toBe(0);
    expect(row.deliveredAt).toBeNull();
    expect(row.attempts).toBe(1);
    expect(row.lastError).toBe("Queue delivery unavailable");
    expect(row.lastError).not.toContain("synthetic-secret");
    expect(locked).toHaveBeenCalledWith("update", { skipLocked: true });
    await expect(service.dispatchOnce()).resolves.toBe(1);
    expect(row.deliveredAt).toBeInstanceOf(Date);
    expect(row.attempts).toBe(2);
    expect(row.lastError).toBeNull();
  });

  it("reuses the deterministic outbox job id when delivery must retry after a commit failure", async () => {
    const { service, state, add, row } = fixture();
    const jobIds = new Set<string>();
    add.mockImplementation(
      async (_topic: string, _payload: unknown, options: { jobId: string }) => {
        jobIds.add(options.jobId);
        return { id: options.jobId };
      },
    );
    state.failNextCommit = true;
    await expect(service.dispatchOnce()).rejects.toThrow("Synthetic database commit failure");
    expect(row.deliveredAt).toBeNull();
    await expect(service.dispatchOnce()).resolves.toBe(1);
    expect(add).toHaveBeenCalledTimes(2);
    expect(jobIds).toEqual(new Set([`outbox-${row.id}`]));
    expect(add.mock.calls[1][2]).toMatchObject({
      jobId: `outbox-${row.id}`,
      removeOnComplete: false,
      removeOnFail: false,
    });
  });

  it("coalesces concurrent dispatch requests until the current delivery completes", async () => {
    const { service, transaction, add, row } = fixture();
    let finish: (() => void) | undefined;
    add.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const first = service.dispatchOnce();
    const second = service.dispatchOnce();
    expect(transaction).toHaveBeenCalledTimes(1);
    await Promise.resolve();
    await Promise.resolve();
    expect(add).toHaveBeenCalledTimes(1);
    finish?.();
    await expect(Promise.all([first, second])).resolves.toEqual([1, 1]);
    expect(row.deliveredAt).toBeInstanceOf(Date);
    await expect(service.dispatchOnce()).resolves.toBe(0);
    expect(transaction).toHaveBeenCalledTimes(2);
  });
});
