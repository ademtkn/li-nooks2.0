import type { CompleteLogRequest, ProgressRequest } from "@linooks/contracts";
import { BadRequestException, ConflictException } from "@nestjs/common";
import type { ReadingLogRecord } from "../../database/schema";

type ProgressState = Pick<ReadingLogRecord, "completed" | "pagesRead" | "secondsSpent">;

export function nextProgress(log: ProgressState, input: ProgressRequest, pageCount: number) {
  if (log.completed) throw new ConflictException();
  if (input.lastPage > pageCount) throw new BadRequestException();
  return {
    pagesRead: Math.max(log.pagesRead, input.lastPage),
    secondsSpent: Math.max(log.secondsSpent, input.secondsSpent ?? 0),
  };
}

export function completionProgress(
  log: ProgressState,
  input: CompleteLogRequest,
  pageCount: number,
) {
  if (log.completed) return null;
  if (input.pagesRead > pageCount) throw new BadRequestException();
  // A completion request cannot invent progress that has never been recorded.
  if (input.pagesRead !== pageCount || log.pagesRead < pageCount) throw new ConflictException();
  return { pagesRead: pageCount, secondsSpent: Math.max(log.secondsSpent, input.secondsSpent) };
}
