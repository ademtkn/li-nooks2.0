"use client";

import { useI18n } from "@/i18n/client";
import { USE_API } from "@/lib/kid-api-config";
import { kidApiText } from "@/lib/kid-api-copy";
import { quizApi } from "@/lib/quiz-api";
import { quizText } from "@/lib/quiz-copy";
import type {
  BookDetail,
  QuizAttemptResult,
  QuizQuestionsPayload,
  SubmitQuizAttemptRequest,
} from "@linooks/contracts";
import { Badge, Button, Card, Mascot, Modal, Progress, cn } from "@linooks/ui/components";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ApiErrorNotice, ApiSessionControls } from "./api-session";
import { StoryIcon } from "./kid-icons";
import { KidShell } from "./kid-shell";

export function QuizScreen({ book, payload }: { book: BookDetail; payload: QuizQuestionsPayload }) {
  const { locale, t } = useI18n();
  const router = useRouter();
  const q = (key: Parameters<typeof quizText>[1], params?: Record<string, string | number>) =>
    quizText(locale, key, params);
  const [stage, setStage] = useState<"intro" | "question" | "result">("intro");
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<ReturnType<typeof quizApi.check> | null>(null);
  const [answers, setAnswers] = useState<SubmitQuizAttemptRequest["answers"]>([]);
  const [result, setResult] = useState<QuizAttemptResult | null>(null);
  const [exitOpen, setExitOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const submission = useRef<SubmitQuizAttemptRequest | null>(null);
  const attemptKey = useRef("");
  const startedAt = useRef(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const question = payload.questions[index];

  // biome-ignore lint/correctness/useExhaustiveDependencies: focus follows screen and question transitions, never answer selection.
  useEffect(() => {
    heading.current?.focus();
  }, [stage, index]);

  function start() {
    setIndex(0);
    setSelected(null);
    setFeedback(null);
    setAnswers([]);
    setResult(null);
    setError(null);
    submission.current = null;
    attemptKey.current = USE_API ? crypto.randomUUID() : "";
    startedAt.current = Date.now();
    setStage("question");
  }
  function choose(choiceId: number) {
    if ((!USE_API && feedback) || pending || submission.current) return;
    setSelected(choiceId);
    if (!USE_API) setFeedback(quizApi.check(book.id, payload.quiz.id, question.id, choiceId));
    setAnswers((previous) => [
      ...previous.filter((answer) => answer.questionId !== question.id),
      { questionId: question.id, choiceIds: [choiceId] },
    ]);
  }
  async function next() {
    if ((USE_API ? selected === null : !feedback) || pending) return;
    if (index < payload.questions.length - 1) {
      setIndex(index + 1);
      setSelected(null);
      setFeedback(null);
      return;
    }
    setPending(true);
    setError(null);
    try {
      submission.current ??= {
        quizId: payload.quiz.id,
        answers: answers.map((answer) => ({
          questionId: answer.questionId,
          choiceIds: [...answer.choiceIds],
        })),
        durationSec: Math.min(
          3600,
          Math.max(0, Math.floor((Date.now() - startedAt.current) / 1000)),
        ),
      };
      const scored = await quizApi.submit(
        book.id,
        submission.current,
        locale,
        USE_API ? attemptKey.current : undefined,
      );
      setResult(scored);
      setStage("result");
    } catch (caught) {
      setError(caught);
    } finally {
      setPending(false);
    }
  }
  function leave() {
    if (stage === "question") setExitOpen(true);
    else router.push("/kid/home");
  }

  return (
    <KidShell path={`/kid/quiz/${book.id}`} libraryLink={false}>
      <ApiSessionControls />
      <div className="mx-auto max-w-2xl pb-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          <Badge tone="info">
            <StoryIcon kind="spark" className="h-4 w-4" />
            {q("quizLabel")}
          </Badge>
          <Button
            variant="ghost"
            size="sm"
            onClick={leave}
            className="min-h-touch text-[var(--lk-muted)]"
          >
            {q("leave")}
          </Button>
        </div>

        {stage === "intro" && (
          <Card className="overflow-hidden p-6 text-center sm:p-10">
            <div className="mx-auto mb-3 flex h-44 items-center justify-center rounded-full bg-[var(--lk-surface-muted)]">
              <Mascot as={Image} pose="books" width={220} className="h-48 w-48 object-contain" />
            </div>
            <p className="mb-3 text-sm font-bold text-[var(--lk-accent)]" lang={book.languageCode}>
              {book.title}
            </p>
            <h1
              ref={heading}
              tabIndex={-1}
              className="text-3xl font-black leading-tight sm:text-4xl"
            >
              {q("title")}
            </h1>
            <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-[var(--lk-muted)]">
              {USE_API ? kidApiText(locale, "quizIntro") : q("intro")}
            </p>
            <div className="my-6 flex flex-wrap justify-center gap-3">
              <Badge>{q("questionTotal", { count: payload.quiz.questionCount })}</Badge>
              <Badge>{q("passing", { score: payload.quiz.passingScore })}</Badge>
              {USE_API && (
                <Badge>{kidApiText(locale, "points", { points: payload.quiz.points })}</Badge>
              )}
            </div>
            <Button variant="gold" size="lg" onClick={start} className="w-full sm:w-auto">
              {q("start")}
              <StoryIcon kind="arrow" className="h-5 w-5" />
            </Button>
            <p className="mt-5 text-xs leading-relaxed text-[var(--lk-muted)]">
              {USE_API ? kidApiText(locale, "serverNotice") : q("demoNotice")}
            </p>
          </Card>
        )}

        {stage === "question" && (
          <div className="space-y-5">
            <Progress
              label={q("questionCount", { current: index + 1, total: payload.questions.length })}
              value={index + ((USE_API ? selected !== null : feedback) ? 1 : 0)}
              max={payload.questions.length}
            />
            <Card className="p-5 sm:p-8">
              <h1
                ref={heading}
                tabIndex={-1}
                lang={book.languageCode}
                className="text-2xl font-black leading-snug sm:text-3xl"
              >
                {question.text}
              </h1>
              {question.imageUrl && (
                <img
                  src={question.imageUrl}
                  alt=""
                  className="mt-4 max-h-56 w-full rounded-xl object-contain"
                />
              )}
              <p className="mt-3 text-sm text-[var(--lk-muted)]">
                {USE_API ? kidApiText(locale, "serverQuiz") : q("chooseOne")}
              </p>
              <div
                className={cn(
                  "mt-6 grid gap-3",
                  question.type === "true_false" ? "grid-cols-2" : "sm:grid-cols-2",
                )}
              >
                {question.choices.map((choice, choiceIndex) => {
                  const isCorrect = feedback?.correctChoiceId === choice.id;
                  const isWrong = feedback && selected === choice.id && !isCorrect;
                  return (
                    <button
                      type="button"
                      key={choice.id}
                      onClick={() => choose(choice.id)}
                      disabled={feedback !== null || pending || submission.current !== null}
                      aria-pressed={selected === choice.id}
                      className={cn(
                        "flex min-h-24 items-center gap-3 rounded-[20px] border-2 p-4 text-left font-bold motion-safe:transition-colors motion-safe:duration-150 disabled:cursor-default",
                        USE_API && selected === choice.id
                          ? "border-[var(--lk-accent)] bg-[var(--lk-surface-muted)]"
                          : isCorrect
                            ? "border-[var(--lk-success)] bg-[color-mix(in_srgb,var(--lk-success)_12%,var(--lk-surface))]"
                            : isWrong
                              ? "border-[var(--lk-danger)] bg-[color-mix(in_srgb,var(--lk-danger)_12%,var(--lk-surface))]"
                              : "border-[var(--lk-control-border)] bg-[var(--lk-surface-raised)] hover:border-[var(--lk-accent)]",
                      )}
                    >
                      <span
                        className={cn(
                          "grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[var(--lk-border)]",
                          isCorrect && "text-[var(--lk-success)]",
                          isWrong && "text-[var(--lk-danger)]",
                        )}
                      >
                        {isCorrect || isWrong ? (
                          <StoryIcon kind={isCorrect ? "check" : "cross"} className="h-5 w-5" />
                        ) : (
                          choiceIndex + 1
                        )}
                      </span>
                      <span lang={book.languageCode}>{choice.text}</span>
                    </button>
                  );
                })}
              </div>
              <output aria-live="polite" className="mt-5 block min-h-20">
                {USE_API && selected !== null && (
                  <span className="block rounded-xl bg-[var(--lk-surface-muted)] p-4 text-sm">
                    {kidApiText(locale, "selected")}
                  </span>
                )}
                {feedback && (
                  <span className="flex items-start gap-3 rounded-card bg-[var(--lk-surface-muted)] p-4">
                    <StoryIcon
                      kind={feedback.correct ? "check" : "spark"}
                      className="mt-0.5 h-6 w-6 shrink-0 text-[var(--lk-accent)]"
                    />
                    <span>
                      <span className="block font-extrabold">
                        {q(feedback.correct ? "correct" : "incorrect")}
                      </span>
                      {!feedback.correct && (
                        <span className="mt-1 block text-sm text-[var(--lk-muted)]">
                          {q("correctAnswer", {
                            answer:
                              question.choices.find(
                                (choice) => choice.id === feedback.correctChoiceId,
                              )?.text ?? "",
                          })}
                        </span>
                      )}
                    </span>
                  </span>
                )}
              </output>
              {error != null &&
                (USE_API ? (
                  <div className="mb-4">
                    <ApiErrorNotice error={error} />
                  </div>
                ) : (
                  <p role="alert" className="mb-3 text-sm font-bold text-[var(--lk-danger)]">
                    {t("common.error")}
                  </p>
                ))}
              <Button
                variant="gold"
                onClick={next}
                disabled={(USE_API ? selected === null : !feedback) || pending}
                className="w-full whitespace-normal"
              >
                {USE_API && error
                  ? kidApiText(locale, "submitRetry")
                  : index === payload.questions.length - 1
                    ? q("finish")
                    : q("next")}
                <StoryIcon kind="arrow" className="h-5 w-5" />
              </Button>
            </Card>
          </div>
        )}

        {stage === "result" && result && (
          <Card className="p-6 text-center sm:p-10">
            <Mascot
              as={Image}
              pose={result.passed ? "celebrate" : "books"}
              width={200}
              className="mx-auto h-40 w-40 object-contain"
            />
            <h1 ref={heading} tabIndex={-1} className="text-3xl font-black">
              {q(result.passed ? "scoreHeading" : "tryAgainTitle")}
            </h1>
            <div
              role="img"
              aria-label={q("stars", {
                stars: result.correctCount === result.totalQuestions ? 3 : result.passed ? 2 : 1,
              })}
              className="my-5 flex justify-center gap-3"
            >
              {[1, 2, 3].map((star) => (
                <StoryIcon
                  key={star}
                  kind="star"
                  className={cn(
                    "h-11 w-11",
                    star <=
                      (result.correctCount === result.totalQuestions ? 3 : result.passed ? 2 : 1)
                      ? "fill-[var(--lk-highlight)] text-[var(--lk-highlight)]"
                      : "text-[var(--lk-border)]",
                  )}
                />
              ))}
            </div>
            <p className="text-6xl font-black tracking-tight text-[var(--lk-accent)]">
              {result.scorePercent}%
            </p>
            <p className="mt-2 text-sm text-[var(--lk-muted)]">
              {q("scoreDetail", { correct: result.correctCount, total: result.totalQuestions })}
            </p>
            <div className="mt-6 flex items-center justify-center gap-2 rounded-card bg-[var(--lk-surface-muted)] p-4 font-extrabold">
              <StoryIcon kind="coin" className="h-6 w-6 text-[var(--lk-highlight)]" />+
              {result.coinsEarned} {q("coins")}
            </div>
            <div className="mt-3 flex items-center gap-4 rounded-card border border-[var(--lk-border)] p-4 text-left">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[var(--lk-surface-muted)] text-[var(--lk-highlight)]">
                <StoryIcon kind="star" className="h-7 w-7" />
              </span>
              <div>
                <p className="font-extrabold">{result.newBadges[0]?.title ?? q("badgeLocked")}</p>
                <p className="mt-1 text-sm text-[var(--lk-muted)]">
                  {result.newBadges[0]?.description ?? q("badgeTitle")}
                </p>
              </div>
            </div>
            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              <Button variant="outline" onClick={start}>
                {q("retry")}
              </Button>
              <Button asChild variant="gold">
                <Link href="/kid/home">{q("done")}</Link>
              </Button>
            </div>
            <p className="mt-5 text-xs leading-relaxed text-[var(--lk-muted)]">
              {USE_API ? kidApiText(locale, "serverNotice") : q("demoNotice")}
            </p>
          </Card>
        )}
      </div>
      <Modal
        open={exitOpen}
        onOpenChange={setExitOpen}
        title={q("exitTitle")}
        description={q("exitDescription")}
        closeLabel={q("stay")}
        footer={
          <>
            <Button variant="outline" onClick={() => setExitOpen(false)}>
              {q("stay")}
            </Button>
            <Button asChild variant="gold">
              <Link href="/kid/home">{q("leaveConfirm")}</Link>
            </Button>
          </>
        }
      >
        <Mascot as={Image} pose="peek" width={120} className="mx-auto h-28 w-28 object-contain" />
      </Modal>
    </KidShell>
  );
}
