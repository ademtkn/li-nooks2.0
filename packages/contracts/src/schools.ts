import { z } from "zod";
import { ActiveStatus, Id, IsoDate } from "./common";
import { JoinRequestStatus, Locale } from "./enums";

export const School = z.object({
  id: Id,
  name: z.string(),
  country: z.string(),
  logoUrl: z.string().url().nullable(),
  locales: z.array(Locale),
  status: ActiveStatus,
  subscriptionExpiresAt: IsoDate.nullable(),
});
export type School = z.infer<typeof School>;

export const ClassRoom = z.object({
  id: Id,
  name: z.string(),
  code: z.string().max(10),
  grade: z.string().nullable(),
  teacherId: Id.nullable(),
  schoolId: Id,
  languageId: Id,
  kidCount: z.number().int().min(0),
  status: ActiveStatus,
});
export type ClassRoom = z.infer<typeof ClassRoom>;

export const TeacherProfile = z.object({
  id: Id,
  name: z.string(),
  email: z.string().email().nullable(),
  phone: z.string().nullable(),
  schoolId: Id,
  status: ActiveStatus,
});
export type TeacherProfile = z.infer<typeof TeacherProfile>;

export const StudentEnrollment = z.object({
  kidId: Id,
  kidName: z.string(),
  avatarUrl: z.string().url().nullable(),
  joinedAt: IsoDate,
  status: ActiveStatus,
});
export type StudentEnrollment = z.infer<typeof StudentEnrollment>;

export const ClassJoinRequest = z.object({
  id: Id,
  kidId: Id,
  kidName: z.string(),
  classId: Id,
  className: z.string(),
  status: JoinRequestStatus,
  createdAt: IsoDate,
});
export type ClassJoinRequest = z.infer<typeof ClassJoinRequest>;

/** Öğretmen: sınıfa toplu öğrenci ekleme. */
export const ImportStudentsRequest = z.object({
  classId: Id,
  students: z
    .array(
      z.object({
        name: z.string().min(1).max(60),
        birthYear: z.number().int().min(2008).max(2024),
        username: z.string().max(30).optional(),
      }),
    )
    .min(1)
    .max(100),
});
export type ImportStudentsRequest = z.infer<typeof ImportStudentsRequest>;

export const PasswordCardsRequest = z.object({
  classId: Id,
  kidIds: z.array(Id).optional(),
});
export type PasswordCardsRequest = z.infer<typeof PasswordCardsRequest>;

export const PasswordCardsResult = z.object({
  downloadUrl: z.string().url(),
  generatedAt: IsoDate,
});
export type PasswordCardsResult = z.infer<typeof PasswordCardsResult>;

export const ClassStats = z.object({
  classId: Id,
  className: z.string(),
  kidCount: z.number().int(),
  booksRead: z.number().int(),
  listenMinutes: z.number().int(),
  pagesRead: z.number().int(),
  quizzesTaken: z.number().int(),
  avgQuizScore: z.number().min(0).max(100).nullable(),
});
export type ClassStats = z.infer<typeof ClassStats>;

export const SchoolStats = z.object({
  schoolId: Id,
  totalKids: z.number().int(),
  totalTeachers: z.number().int(),
  booksRead: z.number().int(),
  listenMinutes: z.number().int(),
  pagesRead: z.number().int(),
  quizzesTaken: z.number().int(),
  classes: z.array(ClassStats),
});
export type SchoolStats = z.infer<typeof SchoolStats>;

export const CreateClassRequest = z.object({
  name: z.string().min(1).max(60),
  grade: z.string().max(20).nullable(),
  schoolId: Id,
  languageId: Id,
  teacherId: Id.nullable(),
});
export type CreateClassRequest = z.infer<typeof CreateClassRequest>;
