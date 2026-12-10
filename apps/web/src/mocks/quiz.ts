import {
  type Locale,
  QuizAttemptResult,
  QuizQuestionsPayload,
  SubmitQuizAttemptRequest,
} from "@linooks/contracts";
import { quizText } from "../lib/quiz-copy";
import { mockReaderBook } from "./reader";

type QuestionSeed = {
  text: string;
  choices: readonly string[];
  correct: number;
  type: "multiple_choice" | "true_false";
};
const seeds: Record<Locale, QuestionSeed[]> = {
  en: [
    {
      text: "Who explored the world with the little owl?",
      choices: ["A fox", "A cloud", "A rabbit", "A dragon"],
      correct: 1,
      type: "multiple_choice",
    },
    {
      text: "The owl and the cloud planted a seed together.",
      choices: ["True", "False"],
      correct: 0,
      type: "true_false",
    },
    {
      text: "What grew from their little seed?",
      choices: ["A silver star", "A tall tree", "A golden flower", "A little boat"],
      correct: 2,
      type: "multiple_choice",
    },
  ],
  ru: [
    {
      text: "Кто отправился исследовать мир с совёнком?",
      choices: ["Лиса", "Облачко", "Кролик", "Дракон"],
      correct: 1,
      type: "multiple_choice",
    },
    {
      text: "Совёнок и облачко вместе посадили семечко.",
      choices: ["Верно", "Неверно"],
      correct: 0,
      type: "true_false",
    },
    {
      text: "Что выросло из маленького семечка?",
      choices: ["Серебряная звезда", "Высокое дерево", "Золотой цветок", "Маленькая лодка"],
      correct: 2,
      type: "multiple_choice",
    },
  ],
  ky: [
    {
      text: "Кичинекей үкү менен дүйнөнү ким кыдырды?",
      choices: ["Түлкү", "Булут", "Коён", "Ажыдаар"],
      correct: 1,
      type: "multiple_choice",
    },
    {
      text: "Үкү менен булут чогуу урук эгишти.",
      choices: ["Туура", "Туура эмес"],
      correct: 0,
      type: "true_false",
    },
    {
      text: "Кичинекей уруктан эмне өсүп чыкты?",
      choices: ["Күмүш жылдыз", "Бийик дарак", "Алтын гүл", "Кичинекей кайык"],
      correct: 2,
      type: "multiple_choice",
    },
  ],
};

/** Only this bundled fictional story is graded here. API quizzes must be graded by the API. */
export function mockQuizPayload(bookId: number): QuizQuestionsPayload | null {
  const book = mockReaderBook(bookId);
  if (!book?.hasQuiz || !book.quiz) return null;
  return QuizQuestionsPayload.parse({
    quiz: {
      id: book.quiz.id,
      bookId,
      title: book.title,
      questionCount: 3,
      points: 30,
      passingScore: 60,
    },
    questions: seeds[book.languageCode].map((question, index) => ({
      id: bookId * 100 + index + 1,
      position: index + 1,
      type: question.type,
      text: question.text,
      imageUrl: null,
      choices: question.choices.map((text, choice) => ({
        id: (bookId * 100 + index + 1) * 10 + choice + 1,
        text,
      })),
    })),
  });
}

export function mockQuizFeedback(bookId: number, questionId: number, choiceId: number) {
  const payload = mockQuizPayload(bookId);
  const book = mockReaderBook(bookId);
  const questionIndex =
    payload?.questions.findIndex((question) => question.id === questionId) ?? -1;
  const question = payload?.questions[questionIndex];
  if (!book || !question || !question.choices.some((choice) => choice.id === choiceId))
    throw new Error("Unknown demo answer");
  const correctChoiceId = question.choices[seeds[book.languageCode][questionIndex].correct].id;
  return { correct: choiceId === correctChoiceId, correctChoiceId };
}

const badgeIcon = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill="#f5cd52" d="m32 4 8 17 19 3-14 13 4 19-17-9-17 9 4-19L5 24l19-3z"/></svg>')}`;

export function mockQuizGrade(bookId: number, value: unknown, locale: Locale): QuizAttemptResult {
  const input = SubmitQuizAttemptRequest.parse(value);
  const payload = mockQuizPayload(bookId);
  if (
    !payload ||
    input.quizId !== payload.quiz.id ||
    input.answers.length !== payload.questions.length ||
    new Set(input.answers.map((answer) => answer.questionId)).size !== payload.questions.length
  )
    throw new Error("Incomplete demo attempt");
  let correctCount = 0;
  for (const answer of input.answers) {
    if (answer.choiceIds.length !== 1) throw new Error("Choose one demo answer");
    if (mockQuizFeedback(bookId, answer.questionId, answer.choiceIds[0]).correct) correctCount += 1;
  }
  const scorePercent = Math.round((correctCount / payload.questions.length) * 100);
  const passed = scorePercent >= payload.quiz.passingScore;
  return QuizAttemptResult.parse({
    attemptId: payload.quiz.id,
    scorePercent,
    passed,
    correctCount,
    totalQuestions: payload.questions.length,
    pointsEarned: correctCount * 10,
    coinsEarned: passed ? 10 : 0,
    newBadges:
      correctCount === payload.questions.length
        ? [
            {
              id: bookId,
              title: quizText(locale, "badgeTitle"),
              description: quizText(locale, "badgeDescription"),
              iconUrl: badgeIcon,
            },
          ]
        : [],
  });
}
