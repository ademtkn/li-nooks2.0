import assert from "node:assert/strict";
import { test } from "node:test";
import { QuizAttemptResult, QuizQuestionsPayload } from "@linooks/contracts";
import { mockBooks } from "./data";
import { mockQuizFeedback, mockQuizGrade, mockQuizPayload } from "./quiz";
import { mockReaderBook } from "./reader";

test("demo quiz availability agrees with the book and never exposes correctness fields", () => {
  let available = 0;
  let unavailable = 0;
  for (const summary of mockBooks) {
    const book = mockReaderBook(summary.id);
    const payload = mockQuizPayload(summary.id);
    assert.equal(payload !== null, book?.hasQuiz);
    if (!payload) {
      unavailable += 1;
      continue;
    }
    available += 1;
    QuizQuestionsPayload.parse(payload);
    assert.equal(payload.quiz.id, book?.quiz?.id);
    assert.equal(payload.quiz.questionCount, payload.questions.length);
    assert.ok(payload.questions.some((question) => question.choices.length === 4));
    assert.ok(
      payload.questions.some(
        (question) => question.type === "true_false" && question.choices.length === 2,
      ),
    );
    assert.doesNotMatch(JSON.stringify(payload), /is_correct|isCorrect|correctChoice/);
  }
  assert.ok(available > 0 && unavailable > 0);
  assert.equal(mockQuizPayload(99999), null);
});

test("bundled quiz evaluation produces a contract result and rejects duplicate or invented answers", () => {
  const payload = mockQuizPayload(1);
  assert.ok(payload);
  const answers = payload.questions.map((question) => ({
    questionId: question.id,
    choiceIds: [
      question.choices.find((choice) => mockQuizFeedback(1, question.id, choice.id).correct)?.id ??
        0,
    ],
  }));
  const input = { quizId: payload.quiz.id, answers, durationSec: 12 };
  const result = QuizAttemptResult.parse(mockQuizGrade(1, input, "en"));
  assert.equal(result.scorePercent, 100);
  assert.equal(result.passed, true);
  assert.equal(result.newBadges.length, 1);
  assert.equal(result.coinsEarned, 10);
  assert.throws(() =>
    mockQuizGrade(1, { ...input, answers: [answers[0], answers[0], answers[0]] }, "en"),
  );
  assert.throws(() =>
    mockQuizGrade(
      1,
      { ...input, answers: [{ questionId: 9999, choiceIds: [9999] }, ...answers.slice(1)] },
      "en",
    ),
  );
  assert.throws(() => mockQuizGrade(1, { ...input, quizId: payload.quiz.id + 1 }, "en"));
});

test("a low score encourages another attempt without inventing a badge or coins", () => {
  const payload = mockQuizPayload(1);
  assert.ok(payload);
  const answers = payload.questions.map((question) => ({
    questionId: question.id,
    choiceIds: [
      question.choices.find((choice) => !mockQuizFeedback(1, question.id, choice.id).correct)?.id ??
        0,
    ],
  }));
  const result = mockQuizGrade(1, { quizId: payload.quiz.id, answers, durationSec: 10 }, "ky");
  assert.equal(result.scorePercent, 0);
  assert.equal(result.passed, false);
  assert.equal(result.coinsEarned, 0);
  assert.deepEqual(result.newBadges, []);
});
