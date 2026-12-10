import type { QuizGraph } from "./quizzes.rules";

export function syntheticQuizGraph(): QuizGraph {
  const timestamp = {
    createdAt: new Date("2026-12-10T00:00:00Z"),
    updatedAt: new Date("2026-12-10T00:00:00Z"),
  };
  return {
    quiz: {
      id: 7,
      bookId: 8,
      creatorId: "00000000-0000-4000-8000-000000000001",
      title: "Synthetic quiz",
      points: 10,
      passingScore: 60,
      ...timestamp,
    },
    questions: [
      {
        id: 11,
        quizId: 7,
        position: 1,
        type: "multiple_choice",
        text: "Synthetic question one",
        imageUrl: null,
        ...timestamp,
      },
      {
        id: 12,
        quizId: 7,
        position: 2,
        type: "true_false",
        text: "Synthetic question two",
        imageUrl: null,
        ...timestamp,
      },
    ],
    choices: [
      { id: 21, questionId: 11, position: 1, text: "First", isCorrect: true, ...timestamp },
      { id: 22, questionId: 11, position: 2, text: "Second", isCorrect: true, ...timestamp },
      { id: 23, questionId: 11, position: 3, text: "Third", isCorrect: false, ...timestamp },
      { id: 24, questionId: 12, position: 1, text: "True", isCorrect: false, ...timestamp },
      { id: 25, questionId: 12, position: 2, text: "False", isCorrect: true, ...timestamp },
    ],
  };
}
export const syntheticSubmission = () => ({
  quizId: 7,
  answers: [
    { questionId: 11, choiceIds: [21, 22] },
    { questionId: 12, choiceIds: [25] },
  ],
  durationSec: 12,
});
