import { z } from "zod";
import { Id } from "./common";
import { PeriodPreset } from "./enums";

export const ReportMetrics = z.enum([
  "books_read",
  "listen_minutes",
  "pages_read",
  "quizzes_taken",
  "avg_quiz_score",
  "coins_earned",
  "active_kids",
]);
export type ReportMetrics = z.infer<typeof ReportMetrics>;

export const ReportRequest = z.object({
  period: z.object({
    preset: PeriodPreset.default("month"),
    from: z.string().datetime({ offset: true }).optional(),
    to: z.string().datetime({ offset: true }).optional(),
  }),
  groupBy: z.enum(["day", "week", "month"]).default("day"),
  metrics: z.array(ReportMetrics).min(1).max(7),
  classId: Id.optional(),
  schoolId: Id.optional(),
  bookId: Id.optional(),
  levelCode: z.string().optional(),
});
export type ReportRequest = z.infer<typeof ReportRequest>;

export const ReportRow = z.object({
  label: z.string(),
  values: z.record(z.string(), z.number()),
});
export type ReportRow = z.infer<typeof ReportRow>;

export const ReportResult = z.object({
  title: z.string(),
  period: z.object({ from: z.string(), to: z.string() }),
  rows: z.array(ReportRow),
  totals: z.record(z.string(), z.number()),
});
export type ReportResult = z.infer<typeof ReportResult>;

/** Büyük raporlar asenkron üretilir. */
export const ExportJob = z.object({
  jobId: z.string(),
  status: z.enum(["queued", "processing", "ready", "failed"]),
  downloadUrl: z.string().url().nullable(),
  createdAt: z.string().datetime({ offset: true }),
});
export type ExportJob = z.infer<typeof ExportJob>;
