import { BadRequestException, ConflictException } from "@nestjs/common";
import { canonicalSubmission, gradeQuiz, quizAttemptIdentity } from "./quizzes.rules";
import { syntheticQuizGraph, syntheticSubmission } from "./quizzes.test-fixtures";

describe("server quiz grading", () => {
  it("grades exact multi-select sets and true/false using only the server key", () => {
    expect(gradeQuiz(syntheticQuizGraph(), syntheticSubmission())).toEqual({
      correctCount: 2,
      totalQuestions: 2,
      scorePercent: 100,
      passed: true,
    });
    const input = syntheticSubmission();
    input.answers[0].choiceIds = [21];
    expect(gradeQuiz(syntheticQuizGraph(), input)).toEqual({
      correctCount: 1,
      totalQuestions: 2,
      scorePercent: 50,
      passed: false,
    });
    input.answers[0].choiceIds = [21, 22, 23];
    expect(gradeQuiz(syntheticQuizGraph(), input).correctCount).toBe(1);
  });

  it.each([
    { answers: [{ questionId: 11, choiceIds: [21, 22] }] },
    {
      answers: [
        { questionId: 11, choiceIds: [21, 22] },
        { questionId: 11, choiceIds: [21, 22] },
      ],
    },
    {
      answers: [
        { questionId: 11, choiceIds: [21, 21] },
        { questionId: 12, choiceIds: [25] },
      ],
    },
    {
      answers: [
        { questionId: 11, choiceIds: [25] },
        { questionId: 12, choiceIds: [25] },
      ],
    },
    {
      answers: [
        { questionId: 99, choiceIds: [21] },
        { questionId: 12, choiceIds: [25] },
      ],
    },
  ])("rejects missing, repeated or foreign answers before rewarding", (patch) => {
    expect(() => gradeQuiz(syntheticQuizGraph(), { ...syntheticSubmission(), ...patch })).toThrow(
      BadRequestException,
    );
  });

  it("does not turn rounded 2/3 into a 67% pass", () => {
    const graph = syntheticQuizGraph();
    const timestamp = { createdAt: new Date(), updatedAt: new Date() };
    graph.quiz.passingScore = 67;
    graph.questions.push({ ...graph.questions[1], id: 13, position: 3 });
    graph.choices.push(
      { id: 26, questionId: 13, position: 1, text: "True", isCorrect: true, ...timestamp },
      { id: 27, questionId: 13, position: 2, text: "False", isCorrect: false, ...timestamp },
    );
    const input = syntheticSubmission();
    input.answers.push({ questionId: 13, choiceIds: [27] });
    expect(gradeQuiz(graph, input)).toEqual({
      correctCount: 2,
      totalQuestions: 3,
      scorePercent: 66.67,
      passed: false,
    });
  });

  it("refuses malformed published quizzes without leaking the key", () => {
    const graph = syntheticQuizGraph();
    graph.choices[4].isCorrect = false;
    expect(() => gradeQuiz(graph, syntheticSubmission())).toThrow(ConflictException);
    graph.questions = [];
    expect(() => gradeQuiz(graph, syntheticSubmission())).toThrow(ConflictException);
  });

  it("canonicalizes only order, preserving the submitted payload and retry identity", () => {
    const input = syntheticSubmission();
    const original = structuredClone(input);
    const reordered = {
      ...input,
      answers: [...input.answers]
        .reverse()
        .map((answer) => ({ ...answer, choiceIds: [...answer.choiceIds].reverse() })),
    };
    expect(quizAttemptIdentity(input)).toEqual(quizAttemptIdentity(reordered));
    expect(canonicalSubmission(reordered)).toEqual(original);
    expect(input).toEqual(original);
    expect(quizAttemptIdentity(input, "retry-1").idempotencyKey).not.toContain("retry-1");
    expect(quizAttemptIdentity(input, "retry-1").requestHash).not.toBe(
      quizAttemptIdentity({ ...input, durationSec: 13 }, "retry-1").requestHash,
    );
  });

  it.each([
    { key: "" },
    { key: "x".repeat(129) },
    { key: "secret\nvalue" },
    { key: ["duplicate", "key"] },
  ])("rejects malformed idempotency headers", ({ key }) => {
    expect(() => quizAttemptIdentity(syntheticSubmission(), key)).toThrow(BadRequestException);
  });
});
