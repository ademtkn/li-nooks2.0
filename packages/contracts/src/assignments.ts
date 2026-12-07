import { z } from "zod";
import { Id, IsoDate } from "./common";
import { AssignmentStatus } from "./enums";
import { BookSummary } from "./books";

export const Assignment = z.object({
  id: Id,
  title: z.string(),
  book: BookSummary,
  classId: Id.nullable(),
  kidIds: z.array(Id).nullable(),
  quizRequired: z.boolean(),
  dueDate: IsoDate.nullable(),
  assignedByName: z.string(),
  createdAt: IsoDate,
  status: AssignmentStatus,
  progress: z.object({ completed: z.number().int(), total: z.number().int() }),
});
export type Assignment = z.infer<typeof Assignment>;

export const CreateAssignmentRequest = z.object({
  title: z.string().min(1).max(120),
  bookId: Id,
  classId: Id.optional(),
  kidIds: z.array(Id).max(100).optional(),
  quizRequired: z.boolean().default(false),
  dueDate: IsoDate.nullable().optional(),
});
export type CreateAssignmentRequest = z.infer<typeof CreateAssignmentRequest>;

export const AssignmentKidStatus = z.object({
  kidId: Id,
  kidName: z.string(),
  status: AssignmentStatus,
  finishedAt: IsoDate.nullable(),
  quizScore: z.number().min(0).max(100).nullable(),
});
export type AssignmentKidStatus = z.infer<typeof AssignmentKidStatus>;
