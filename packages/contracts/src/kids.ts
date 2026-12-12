import { z } from "zod";
import { Id, IsoDate } from "./common";
import { Locale } from "./enums";

export const KidProfile = z.object({
  id: Id,
  name: z.string().min(1).max(60),
  avatarUrl: z.string().url().nullable(),
  wallpaperUrl: z.string().url().nullable(),
  birthYear: z.number().int().min(2008).max(2024),
  levelCode: z.string(),
  classCode: z.string().nullable(),
  coins: z.number().int().min(0),
  streakDays: z.number().int().min(0),
  createdAt: IsoDate,
});
export type KidProfile = z.infer<typeof KidProfile>;

export const KidStats = z.object({
  booksRead: z.number().int().min(0),
  booksListened: z.number().int().min(0),
  quizzesTaken: z.number().int().min(0),
  pagesRead: z.number().int().min(0),
  listenMinutes: z.number().int().min(0),
  badgesEarned: z.number().int().min(0),
});
export type KidStats = z.infer<typeof KidStats>;

export const CreateKidRequest = z.object({
  name: z.string().min(1).max(60),
  birthYear: z.number().int().min(2008).max(2024),
  avatarId: Id.optional(),
  levelCode: z.string().optional(),
  classCode: z.string().max(10).optional(),
  pin: z.string().regex(/^\d{4}$/),
});
export type CreateKidRequest = z.infer<typeof CreateKidRequest>;

export const UpdateKidRequest = CreateKidRequest.partial()
  .omit({ pin: true })
  .extend({
    pin: z
      .string()
      .regex(/^\d{4}$/)
      .optional(),
  });
export type UpdateKidRequest = z.infer<typeof UpdateKidRequest>;

export const ParentProfile = z.object({
  id: Id,
  fullName: z.string(),
  email: z.string().email().nullable(),
  locale: Locale,
});
export type ParentProfile = z.infer<typeof ParentProfile>;

/** Veli ses kaydı özeti. */
export const ParentRecording = z.object({
  id: Id,
  bookId: Id,
  bookTitle: z.string(),
  coverUrl: z.string().url(),
  pageCount: z.number().int().min(1),
  status: z.enum(["draft", "ready"]),
  createdAt: IsoDate,
});
export type ParentRecording = z.infer<typeof ParentRecording>;

export const RecordingPage = z.object({
  position: z.number().int().min(1),
  audioUrl: z.string().url().nullable(),
  durationMs: z.number().int().nullable(),
});
export type RecordingPage = z.infer<typeof RecordingPage>;

export const KidDailyStat = z.object({
  date: z.string(),
  minutesRead: z.number().int(),
  pagesRead: z.number().int(),
  booksFinished: z.number().int(),
  quizzesPassed: z.number().int(),
});
export type KidDailyStat = z.infer<typeof KidDailyStat>;
