import {
  Id,
  type Locale,
  QuizAttemptResult,
  QuizQuestionsPayload,
  SubmitQuizAttemptRequest,
} from "@linooks/contracts";
import { mockQuizFeedback, mockQuizGrade, mockQuizPayload } from "../mocks/quiz";

/** Demo-only adapter: no network, account changes, reading writes or reward persistence. */
export const quizApi = {
  async load(bookId: number): Promise<QuizQuestionsPayload | null> {
    const payload = mockQuizPayload(Id.parse(bookId));
    return payload ? QuizQuestionsPayload.parse(payload) : null;
  },
  check(bookId: number, quizId: number, questionId: number, choiceId: number) {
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
  ): Promise<QuizAttemptResult> {
    return QuizAttemptResult.parse(
      mockQuizGrade(Id.parse(bookId), SubmitQuizAttemptRequest.parse(input), locale),
    );
  },
};
