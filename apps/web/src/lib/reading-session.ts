import { CompleteLogRequest, type Locale, ProgressRequest } from "@linooks/contracts";
import type { ReadingReward } from "./kid-api-client";

type ReadingTransport = {
  openReading(bookId: number, locale: Locale): Promise<number>;
  progress(logId: number, input: ProgressRequest, locale: Locale): Promise<unknown>;
  complete(logId: number, input: CompleteLogRequest, locale: Locale): Promise<ReadingReward>;
};
/** Serialized monotonic writes. A failed completion is retried with the same log and frozen body. */
export function createReadingSession({
  bookId,
  locale,
  transport,
  now = Date.now,
}: { bookId: number; locale: Locale; transport: ReadingTransport; now?: () => number }) {
  let activeSince: number | null = now();
  let activeMs = 0;
  let maxPage = 1;
  let queue: Promise<unknown> = Promise.resolve();
  let completion: CompleteLogRequest | null = null;
  let completing: Promise<ReadingReward> | null = null;
  let completionProgressWritten = false;
  let reward: ReadingReward | null = null;
  const seconds = () =>
    Math.min(
      7200,
      Math.max(0, Math.floor((activeMs + (activeSince === null ? 0 : now() - activeSince)) / 1000)),
    );
  let opened: Promise<number> | null = null;
  const open = () => {
    if (opened) return opened;
    const operation = Promise.resolve().then(() => transport.openReading(bookId, locale));
    opened = operation;
    operation.catch(() => {
      if (opened === operation) opened = null;
    });
    return operation;
  };
  function setActive(active: boolean) {
    if (!active && activeSince !== null) {
      activeMs += Math.max(0, now() - activeSince);
      activeSince = null;
    } else if (active && activeSince === null) activeSince = now();
  }
  function progress(lastPage: number) {
    if (reward || completion) return Promise.resolve();
    maxPage = Math.max(maxPage, ProgressRequest.parse({ lastPage }).lastPage);
    const input = ProgressRequest.parse({ lastPage: maxPage, secondsSpent: seconds() });
    const operation = queue
      .catch(() => {})
      .then(async () => transport.progress(await open(), input, locale));
    queue = operation;
    return operation;
  }
  function complete(pagesRead: number) {
    if (reward) return Promise.resolve(reward);
    if (completing) return completing;
    completion ??= CompleteLogRequest.parse({ pagesRead, secondsSpent: seconds() });
    const input = completion;
    const operation = queue
      .catch(() => {})
      .then(async () => {
        const logId = await open();
        if (!completionProgressWritten) {
          await transport.progress(
            logId,
            ProgressRequest.parse({ lastPage: input.pagesRead, secondsSpent: input.secondsSpent }),
            locale,
          );
          completionProgressWritten = true;
        }
        const result = await transport.complete(logId, input, locale);
        reward = result;
        setActive(false);
        return result;
      });
    completing = operation;
    operation.catch(() => {
      if (completing === operation) completing = null;
    });
    return operation;
  }
  return { open, progress, complete, setActive };
}
