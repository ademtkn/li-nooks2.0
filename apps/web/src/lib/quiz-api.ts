import {
  Id,
  type Locale,
  QuizAttemptResult,
  QuizQuestionsPayload,
  SubmitQuizAttemptRequest,
} from "@linooks/contracts";
import { mockQuizFeedback, mockQuizGrade, mockQuizPayload } from "../mocks/quiz";

import { kidApi } from "./kid-api-client";
import { USE_API } from "./kid-api-config";

/** Mode-switched adapter: no network, account changes, reading writes or reward persistence. */
export const quizApi = {
  async load(bookId: number, locale: Locale = "en"): Promise<QuizQuestionsPayload | null> {
    if (USE_API) return kidApi.quiz(bookId, locale);
    const payload = mockQuizPayload(Id.parse(bookId));
    return payload ? QuizQuestionsPayload.parse(payload) : null;
  },
  check(bookId: number, quizId: number, questionId: number, choiceId: number) {
    if (USE_API) throw new Error("Connected quizzes are graded only by the server");
    const input = SubmitQuizAttemptRequest.parse({
      quizId,
      answers: [{ questionId, choiceIds: [choiceId] }],
      durationSec: 0,
    });
    const payload = mockQuizPayload(bookId);
    if (!payload || input.quizId !== payload.quiz.id) throw new Error("Unknown demo quiz");
    return mockQuizFeedback(bookId, questionId, choiceId);
  },
  async submit(
    bookId: number,
    input: SubmitQuizAttemptRequest,
    locale: Locale,
    idempotencyKey?: string,
  ): Promise<QuizAttemptResult> {
    if (USE_API) {
      if (!idempotencyKey) throw new Error("A stable attempt key is required");
      return kidApi.submitQuiz(input, locale, idempotencyKey);
    }
    return QuizAttemptResult.parse(
      mockQuizGrade(Id.parse(bookId), SubmitQuizAttemptRequest.parse(input), locale),
    );
  },
};
