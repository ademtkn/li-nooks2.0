import { z } from "zod";
import { Id, IsoDate } from "./common";
import { KidReadMode, ReadingSource } from "./enums";
import { KidStats } from "./kids";

/** Okuma oturumu açma. */
export const OpenLogRequest = z.object({
  kidId: Id,
  bookId: Id,
  mode: KidReadMode,
  source: ReadingSource,
});
export type OpenLogRequest = z.infer<typeof OpenLogRequest>;

/** Sayfa ilerlemesi (kitap açıkken belirli aralıklarla). */
export const ProgressRequest = z.object({
  lastPage: z.number().int().min(1),
  secondsSpent: z.number().int().min(0).max(7200).optional(),
});
export type ProgressRequest = z.infer<typeof ProgressRequest>;

export const CompleteLogRequest = z.object({
  pagesRead: z.number().int().min(1),
  secondsSpent: z.number().int().min(0).max(7200),
});
export type CompleteLogRequest = z.infer<typeof CompleteLogRequest>;

export const ReadingLog = z.object({
  id: Id,
  bookId: Id,
  title: z.string(),
  coverUrl: z.string().url(),
  mode: KidReadMode,
  pagesRead: z.number().int(),
  secondsSpent: z.number().int(),
  startedAt: IsoDate,
  finishedAt: IsoDate.nullable(),
  completed: z.boolean(),
});
export type ReadingLog = z.infer<typeof ReadingLog>;

export const DailyActivity = z.object({
  date: z.string(),
  kidsActive: z.number().int(),
  booksRead: z.number().int(),
  listenMinutes: z.number().int(),
  pagesRead: z.number().int(),
  quizzesTaken: z.number().int(),
});
export type DailyActivity = z.infer<typeof DailyActivity>;

/** Öğretmen/kurum ana sayfa istatistikleri. */
export const TeacherDashboardStats = z.object({
  totals: z.object({
    booksRead: z.number().int(),
    listenMinutes: z.number().int(),
    pagesRead: z.number().int(),
    quizzesTaken: z.number().int(),
    activeKids: z.number().int(),
  }),
  recentReaders: z.array(
    z.object({
      kidId: Id,
      kidName: z.string(),
      bookTitle: z.string(),
      lastPage: z.number().int(),
      at: IsoDate,
    }),
  ),
  daily: z.array(DailyActivity),
});
export type TeacherDashboardStats = z.infer<typeof TeacherDashboardStats>;

export const KidReadingStats = KidStats.extend({
  daily: z.array(
    z.object({
      date: z.string(),
      minutesRead: z.number().int(),
      pagesRead: z.number().int(),
      booksFinished: z.number().int(),
    }),
  ),
});
export type KidReadingStats = z.infer<typeof KidReadingStats>;
