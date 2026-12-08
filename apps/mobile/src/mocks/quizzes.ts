import type { Badge, QuizQuestionsPayload } from "@linooks/contracts";

/** Mock quiz — Hafta 4'te API'ye bağlanacak (booksApi / GET /books/{id}/quiz). */
export const mockQuiz: QuizQuestionsPayload = {
  quiz: {
    id: 1,
    bookId: 1,
    title: "The Turnip Quiz",
    questionCount: 3,
    points: 10,
    passingScore: 60,
  },
  questions: [
    {
      id: 1,
      position: 1,
      type: "multiple_choice",
      text: "Hikâyede ilk kim turpu çekmeye çalıştı?",
      imageUrl: null,
      choices: [
        { id: 11, text: "Dede" },
        { id: 12, text: "Nine" },
        { id: 13, text: "Torun" },
        { id: 14, text: "Köpek" },
      ],
    },
    {
      id: 2,
      position: 2,
      type: "multiple_choice",
      text: "En son kim gelince turp çıktı?",
      imageUrl: null,
      choices: [
        { id: 21, text: "Kedi" },
        { id: 22, text: "Fare" },
        { id: 23, text: "Köpek" },
        { id: 24, text: "Dede" },
      ],
    },
    {
      id: 3,
      position: 3,
      type: "true_false",
      text: "Birlikte çekince turp yerinden çıktı.",
      imageUrl: null,
      choices: [
        { id: 31, text: "Doğru" },
        { id: 32, text: "Yanlış" },
      ],
    },
  ],
};

/** Mock cevap anahtarı (yalnızca mock — gerçek değerlendirme sunucuda, docs/02 kural 7). */
export const mockAnswerKey: Record<number, number[]> = {
  1: [11],
  2: [22],
  3: [31],
};

export const mockQuizBadge: Badge = {
  id: 1,
  title: "Quiz Ustası",
  description: "Bir kitap quizini tamamladın!",
  iconUrl: "",
};
