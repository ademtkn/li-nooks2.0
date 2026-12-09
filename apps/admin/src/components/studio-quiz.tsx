"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  QUIZ_QUESTION_MAX,
  type StudioQuiz as QuizDraft,
  type StudioChoice,
  type StudioQuestion,
  collectQuizErrors,
  createQuestion,
} from "@/lib/book-form";
import { cn } from "@/lib/cn";
import type { QuestionType } from "@linooks/contracts";
import { useState } from "react";

export function StudioQuiz({
  quiz,
  bookId,
  showErrors,
  onQuiz,
}: {
  quiz: QuizDraft;
  bookId: number;
  showErrors: boolean;
  onQuiz: (update: (quiz: QuizDraft) => QuizDraft) => void;
}) {
  const [preview, setPreview] = useState(false);
  const [capNote, setCapNote] = useState<string | null>(null);
  const errors = collectQuizErrors(quiz, bookId);
  const atCap = quiz.questions.length >= QUIZ_QUESTION_MAX;

  function add(type: QuestionType) {
    let blocked = false;
    onQuiz((current) => {
      if (current.questions.length >= QUIZ_QUESTION_MAX) {
        blocked = true;
        return current;
      }
      return { ...current, questions: [...current.questions, createQuestion(type)] };
    });
    setCapNote(blocked ? "En fazla 20 soru. Yeni soru eklenemez." : null);
  }

  function updateQuestion(id: string, update: (question: StudioQuestion) => StudioQuestion) {
    onQuiz((current) => ({
      ...current,
      questions: current.questions.map((question) =>
        question.id === id ? update(question) : question,
      ),
    }));
  }

  function markCorrect(questionId: string, choiceId: string) {
    updateQuestion(questionId, (question) => ({
      ...question,
      choices: question.choices.map((choice) => ({ ...choice, isCorrect: choice.id === choiceId })),
    }));
  }

  function setChoiceText(questionId: string, choiceId: string, text: string) {
    updateQuestion(questionId, (question) => ({
      ...question,
      choices: question.choices.map((choice) =>
        choice.id === choiceId ? { ...choice, text } : choice,
      ),
    }));
  }

  function miss(key: string) {
    if (!showErrors || !errors[key]) return null;
    return <p className="text-xs text-brand-danger">{errors[key]}</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">Quiz</h2>
          <p className="max-w-2xl text-sm text-slate-600">
            Çoktan seçmeli dört şık veya doğru/yanlış. En fazla 20 soru. Boş quiz yayınlamayı
            durdurmaz.
          </p>
        </div>
        <Button type="button" variant="outline" onClick={() => setPreview((value) => !value)}>
          {preview ? "Düzenlemeye dön" : "Öğrenci önizlemesi"}
        </Button>
      </div>

      {preview ? (
        <StudentPreview quiz={quiz} />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="space-y-1 text-sm" htmlFor="quiz-title">
              <span className="font-medium">Quiz başlığı</span>
              <Input
                id="quiz-title"
                aria-label="Quiz başlığı"
                aria-invalid={Boolean(showErrors && errors.title)}
                maxLength={120}
                value={quiz.title}
                onChange={(event) => {
                  const value = event.target.value;
                  onQuiz((current) => ({ ...current, title: value }));
                }}
              />
              {miss("title")}
            </label>
            <label className="space-y-1 text-sm" htmlFor="quiz-points">
              <span className="font-medium">Puan</span>
              <Input
                id="quiz-points"
                aria-label="Puan"
                aria-invalid={Boolean(showErrors && errors.points)}
                inputMode="numeric"
                value={quiz.points}
                onChange={(event) => {
                  const value = event.target.value;
                  onQuiz((current) => ({ ...current, points: value }));
                }}
              />
              {miss("points")}
            </label>
            <label className="space-y-1 text-sm" htmlFor="quiz-passing">
              <span className="font-medium">Geçme notu</span>
              <Input
                id="quiz-passing"
                aria-label="Geçme notu"
                aria-invalid={Boolean(showErrors && errors.passingScore)}
                inputMode="numeric"
                value={quiz.passingScore}
                onChange={(event) => {
                  const value = event.target.value;
                  onQuiz((current) => ({ ...current, passingScore: value }));
                }}
              />
              {miss("passingScore")}
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" disabled={atCap} onClick={() => add("multiple_choice")}>
              Çoktan seçmeli ekle
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={atCap}
              onClick={() => add("true_false")}
            >
              Doğru / yanlış ekle
            </Button>
            <p className="text-xs text-slate-500">
              {quiz.questions.length} / {QUIZ_QUESTION_MAX} soru
            </p>
          </div>
          {atCap || capNote ? (
            <p className="text-sm text-brand-danger" role="alert">
              En fazla 20 soru. Yeni soru eklenemez.
            </p>
          ) : null}
          {miss("questions")}

          {quiz.questions.length === 0 ? (
            <p className="text-sm text-slate-500">Henüz soru yok.</p>
          ) : (
            <ol className="space-y-3">
              {quiz.questions.map((question, index) => (
                <li key={question.id} className="space-y-3 rounded-md border border-slate-200 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium">
                      {index + 1}.{" "}
                      {question.type === "true_false" ? "Doğru / yanlış" : "Çoktan seçmeli"}
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        onQuiz((current) => ({
                          ...current,
                          questions: current.questions.filter((item) => item.id !== question.id),
                        }))
                      }
                    >
                      Sil
                    </Button>
                  </div>
                  <label className="block space-y-1 text-sm">
                    <span className="font-medium">Soru</span>
                    <textarea
                      rows={2}
                      maxLength={500}
                      aria-label={`${index + 1}. soru`}
                      aria-invalid={Boolean(showErrors && errors[`q-${index}-text`])}
                      className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                      value={question.text}
                      onChange={(event) => {
                        const value = event.target.value;
                        updateQuestion(question.id, (current) => ({ ...current, text: value }));
                      }}
                    />
                    {miss(`q-${index}-text`)}
                    {miss(`q-${index}-correct`)}
                  </label>
                  <fieldset className="space-y-2">
                    <legend className="text-xs font-medium text-slate-600">
                      Doğru cevabı işaretleyin
                    </legend>
                    {question.choices.map((choice, choiceIndex) => (
                      <ChoiceRow
                        key={choice.id}
                        question={question}
                        choice={choice}
                        index={index}
                        choiceIndex={choiceIndex}
                        showErrors={showErrors}
                        error={errors[`q-${index}-c-${choiceIndex}`]}
                        onMark={() => markCorrect(question.id, choice.id)}
                        onText={(text) => setChoiceText(question.id, choice.id, text)}
                      />
                    ))}
                    {miss(`q-${index}-choices`)}
                  </fieldset>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </div>
  );
}

function ChoiceRow({
  question,
  choice,
  index,
  choiceIndex,
  showErrors,
  error,
  onMark,
  onText,
}: {
  question: StudioQuestion;
  choice: StudioChoice;
  index: number;
  choiceIndex: number;
  showErrors: boolean;
  error?: string;
  onMark: () => void;
  onText: (text: string) => void;
}) {
  const locked = question.type === "true_false";
  return (
    <div className="flex items-start gap-2">
      <input
        type="radio"
        className="mt-2"
        name={`correct-${question.id}`}
        aria-label={`${index + 1}. soru, ${choiceIndex + 1}. şık doğru`}
        checked={choice.isCorrect}
        onChange={onMark}
      />
      {locked ? (
        <span className="pt-1.5 text-sm">{choice.text}</span>
      ) : (
        <div className="min-w-0 flex-1 space-y-1">
          <Input
            aria-label={`${index + 1}. soru, ${choiceIndex + 1}. şık`}
            aria-invalid={Boolean(showErrors && error)}
            maxLength={300}
            value={choice.text}
            placeholder={`${choiceIndex + 1}. şık`}
            onChange={(event) => onText(event.target.value)}
          />
          {showErrors && error ? <p className="text-xs text-brand-danger">{error}</p> : null}
        </div>
      )}
    </div>
  );
}

function StudentPreview({ quiz }: { quiz: QuizDraft }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const total = quiz.questions.length;
  const correct = quiz.questions.filter((question) => {
    const picked = question.choices.find((choice) => choice.id === answers[question.id]);
    return picked?.isCorrect;
  }).length;
  const percent = total === 0 ? 0 : Math.round((correct / total) * 100);
  const passing = Number(quiz.passingScore);
  const passed = Number.isFinite(passing) && percent >= passing;

  if (total === 0) {
    return <p className="text-sm text-slate-500">Önizleme için en az bir soru ekleyin.</p>;
  }

  return (
    <div className="space-y-4 rounded-md border border-slate-200 bg-brand-paper p-4">
      <div>
        <p className="text-xs font-medium text-slate-500">Öğrenci görünümü</p>
        <h3 className="text-base font-semibold">{quiz.title.trim() || "Quiz"}</h3>
        <p className="text-xs text-slate-500">
          Geçme notu {quiz.passingScore || "—"} · {quiz.points || "0"} puan
        </p>
      </div>
      <ol className="space-y-4">
        {quiz.questions.map((question, index) => (
          <li key={question.id} className="space-y-2">
            <p className="text-sm font-medium">
              {index + 1}. {question.text.trim() || "Soru metni yok"}
            </p>
            <fieldset className="space-y-1">
              <legend className="sr-only">{index + 1}. sorunun cevabı</legend>
              {question.choices.map((choice) => {
                const picked = answers[question.id] === choice.id;
                const showKey = submitted && choice.isCorrect;
                return (
                  <label
                    key={choice.id}
                    className={cn(
                      "flex items-center gap-2 rounded-md border bg-white px-3 py-2 text-sm",
                      picked ? "border-brand-accent" : "border-slate-200",
                      showKey && "border-brand-dark",
                    )}
                  >
                    <input
                      type="radio"
                      name={`preview-${question.id}`}
                      disabled={submitted}
                      checked={picked}
                      aria-label={`${index + 1}. soru şıkkı ${choice.text || "boş"}`}
                      onChange={() =>
                        setAnswers((current) => ({ ...current, [question.id]: choice.id }))
                      }
                    />
                    <span>{choice.text.trim() || "Boş şık"}</span>
                    {showKey ? (
                      <span className="ml-auto text-xs text-slate-500">Doğru cevap</span>
                    ) : null}
                  </label>
                );
              })}
            </fieldset>
          </li>
        ))}
      </ol>
      {submitted ? (
        <output className="block text-sm font-medium">
          Sonuç: {correct}/{total} · %{percent} · {passed ? "Geçti" : "Kaldı"}
        </output>
      ) : (
        <Button type="button" onClick={() => setSubmitted(true)}>
          Cevapları bitir
        </Button>
      )}
    </div>
  );
}
