import { z } from "zod";
import { Id, IsoDate } from "./common";
import { QuestionType } from "./enums";

/** İstemciye gönderilen seçenek — is_correct ASLA dahil değildir. */
export const QuizChoice = z.object({
  id: Id,
  text: z.string(),
});
export type QuizChoice = z.infer<typeof QuizChoice>;

export const QuizQuestion = z.object({
  id: Id,
  position: z.number().int(),
  type: QuestionType,
  text: z.string(),
  imageUrl: z.string().url().nullable(),
  choices: z.array(QuizChoice).min(2).max(4),
});
export type QuizQuestion = z.infer<typeof QuizQuestion>;

export const Quiz = z.object({
  id: Id,
  bookId: Id,
  title: z.string(),
  questionCount: z.number().int().min(1).max(20),
  points: z.number().int().min(0),
  passingScore: z.number().int().min(0).max(100),
});
export type Quiz = z.infer<typeof Quiz>;

export const QuizQuestionsPayload = z.object({
  quiz: Quiz,
  questions: z.array(QuizQuestion),
});
export type QuizQuestionsPayload = z.infer<typeof QuizQuestionsPayload>;

/** Quiz cevap gönderimi (çoklu seçimde birden çok seçim destekli). */
export const SubmitQuizAttemptRequest = z.object({
  quizId: Id,
  answers: z
    .array(
      z.object({
        questionId: Id,
        choiceIds: z.array(Id).min(1),
      }),
    )
    .min(1)
    .max(20),
  durationSec: z.number().int().min(0).max(3600),
});
export type SubmitQuizAttemptRequest = z.infer<typeof SubmitQuizAttemptRequest>;

export const Badge = z.object({
  id: Id,
  title: z.string(),
  description: z.string(),
  iconUrl: z.string().url(),
});
export type Badge = z.infer<typeof Badge>;

export const QuizAttemptResult = z.object({
  attemptId: Id,
  scorePercent: z.number().min(0).max(100),
  passed: z.boolean(),
  correctCount: z.number().int(),
  totalQuestions: z.number().int(),
  pointsEarned: z.number().int().min(0),
  coinsEarned: z.number().int().min(0),
  newBadges: z.array(Badge),
});
export type QuizAttemptResult = z.infer<typeof QuizAttemptResult>;

export const QuizAttemptSummary = z.object({
  id: Id,
  quizTitle: z.string(),
  bookTitle: z.string(),
  scorePercent: z.number(),
  passed: z.boolean(),
  createdAt: IsoDate,
});
export type QuizAttemptSummary = z.infer<typeof QuizAttemptSummary>;

/** Öğretmen/admin: quiz oluşturma (doğru cevaplar yalnız burada). */
export const QuizUpsertRequest = z.object({
  bookId: Id,
  title: z.string().min(1).max(120),
  points: z.number().int().min(0).default(10),
  passingScore: z.number().int().min(0).max(100).default(60),
  questions: z
    .array(
      z.object({
        type: QuestionType,
        text: z.string().min(1).max(500),
        imageUrl: z.string().url().nullable().optional(),
        choices: z
          .array(
            z.object({
              text: z.string().min(1).max(300),
              isCorrect: z.boolean(),
            }),
          )
          .min(2)
          .max(4),
      }),
    )
    .min(1)
    .max(20),
});
export type QuizUpsertRequest = z.infer<typeof QuizUpsertRequest>;
