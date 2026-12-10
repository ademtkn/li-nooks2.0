import { createHash } from "node:crypto";
import type { SubmitQuizAttemptRequest } from "@linooks/contracts";
import { BadRequestException, ConflictException } from "@nestjs/common";
import type { quizChoices, quizQuestions, quizzes } from "../../database/schema";

export type QuizGraph = {
  quiz: typeof quizzes.$inferSelect;
  questions: (typeof quizQuestions.$inferSelect)[];
  choices: (typeof quizChoices.$inferSelect)[];
};

export function canonicalSubmission(input: SubmitQuizAttemptRequest): SubmitQuizAttemptRequest {
  return {
    ...input,
    answers: input.answers
      .map((answer) => ({ ...answer, choiceIds: [...answer.choiceIds].sort((a, b) => a - b) }))
      .sort((a, b) => a.questionId - b.questionId),
  };
}

/** A body fingerprint supplies retry safety without adding fields to the frozen request. */
export function quizAttemptIdentity(input: SubmitQuizAttemptRequest, key?: unknown) {
  if (key !== undefined && (typeof key !== "string" || !/^[A-Za-z0-9_.:-]{1,128}$/.test(key)))
    throw new BadRequestException("Invalid idempotency key");
  const hash = (value: string) => createHash("sha256").update(value).digest("hex");
  const requestHash = hash(JSON.stringify(canonicalSubmission(input)));
  return {
    requestHash,
    idempotencyKey: key === undefined ? `request:${requestHash}` : `client:${hash(key as string)}`,
  };
}

/** Correctness stays in this server-only graph; response DTOs never include the graph. */
export function gradeQuiz(graph: QuizGraph, input: SubmitQuizAttemptRequest) {
  const questions = [...graph.questions].sort((a, b) => a.position - b.position);
  if (
    questions.length < 1 ||
    questions.length > 20 ||
    questions.some(
      (question, index) => question.quizId !== graph.quiz.id || question.position !== index + 1,
    )
  )
    throw new ConflictException("Quiz content unavailable");
  const submitted = new Map(input.answers.map((answer) => [answer.questionId, answer]));
  if (submitted.size !== input.answers.length || submitted.size !== questions.length)
    throw new BadRequestException("Answer every question once");
  let correctCount = 0;
  for (const question of questions) {
    const choices = graph.choices
      .filter((choice) => choice.questionId === question.id)
      .sort((a, b) => a.position - b.position);
    const correct = choices.filter((choice) => choice.isCorrect).map((choice) => choice.id);
    if (
      choices.length < 2 ||
      choices.length > 4 ||
      !correct.length ||
      choices.some((choice, index) => choice.position !== index + 1) ||
      (question.type === "true_false" && (choices.length !== 2 || correct.length !== 1))
    )
      throw new ConflictException("Quiz content unavailable");
    const answer = submitted.get(question.id);
    if (
      !answer ||
      new Set(answer.choiceIds).size !== answer.choiceIds.length ||
      answer.choiceIds.some((id) => !choices.some((choice) => choice.id === id))
    )
      throw new BadRequestException("Invalid quiz answers");
    if (
      correct.length === answer.choiceIds.length &&
      correct.every((id) => answer.choiceIds.includes(id))
    )
      correctCount += 1;
  }
  const totalQuestions = questions.length;
  return {
    correctCount,
    totalQuestions,
    scorePercent: Math.round((correctCount / totalQuestions) * 10_000) / 100,
    // Compare exact integers, so rounding 2/3 never incorrectly passes a 67% threshold.
    passed: correctCount * 100 >= totalQuestions * graph.quiz.passingScore,
  };
}
