import {
  CompleteLogRequest,
  type OpenLogRequest,
  ProgressRequest,
  QuizAttemptResult,
  type QuizQuestionsPayload,
  ReadingLog,
  SubmitQuizAttemptRequest,
} from "@linooks/contracts";

export type ReadingReward = Pick<QuizAttemptResult, "pointsEarned" | "coinsEarned" | "newBadges">;
type ReadingApi = {
  openLog(input: OpenLogRequest): Promise<{ logId: number }>;
  progressLog(id: number, input: ProgressRequest): Promise<void>;
  completeLog(id: number, input: CompleteLogRequest): Promise<ReadingReward>;
};

/** Per-mounted-profile flow; cumulative counters survive retries without inventing rewards. */
export function createReadingFlow(options: {
  input: OpenLogRequest;
  pageCount: number;
  api: ReadingApi;
  resume?: ReadingLog;
  isCurrent?: () => boolean;
}) {
  const restored = options.resume ? ReadingLog.parse(options.resume) : undefined;
  if (
    restored &&
    (restored.completed ||
      restored.bookId !== options.input.bookId ||
      restored.mode !== options.input.mode ||
      restored.pagesRead < 0 ||
      restored.secondsSpent < 0)
  )
    throw new Error("INVALID_READING_RESUME");
  let opening: Promise<{ logId: number }> | undefined;
  let logId = restored?.id;
  let page = Math.max(1, Math.min(options.pageCount, restored?.pagesRead ?? 1));
  let elapsed = Math.min(7200, restored?.secondsSpent ?? 0);
  let writes: Promise<unknown> = Promise.resolve();
  let completion: Promise<ReadingReward> | undefined;
  let reward: ReadingReward | undefined;
  let frozenCompletion: CompleteLogRequest | undefined;
  let completionProgressWritten = false;
  const current = () => {
    if (options.isCurrent && !options.isCurrent()) throw new Error("READING_SCOPE_CHANGED");
  };
  async function open() {
    current();
    if (logId !== undefined) return { logId };
    if (!opening)
      opening = options.api
        .openLog(options.input)
        .then((result) => {
          current();
          logId = result.logId;
          return result;
        })
        .catch((error) => {
          opening = undefined;
          throw error;
        });
    return opening;
  }
  function progress() {
    const input = ProgressRequest.parse({
      lastPage: frozenCompletion?.pagesRead ?? page,
      secondsSpent: frozenCompletion?.secondsSpent ?? Math.min(7200, Math.floor(elapsed)),
    });
    const next = writes
      .catch(() => undefined)
      .then(async () => {
        current();
        // A completion may already be committed while its response is lost. The
        // API rejects PATCH after completion, so only replay the frozen POST.
        if (reward || completionProgressWritten) return;
        const result = await open();
        current();
        await options.api.progressLog(result.logId, input);
        current();
        if (
          frozenCompletion &&
          input.lastPage === frozenCompletion.pagesRead &&
          input.secondsSpent === frozenCompletion.secondsSpent
        )
          completionProgressWritten = true;
      });
    writes = next;
    return next;
  }
  return {
    open,
    visit(position: number) {
      current();
      if (!Number.isInteger(position) || position < 1 || position > options.pageCount)
        throw new Error("INVALID_PAGE");
      page = Math.max(page, position);
    },
    tick(seconds: number) {
      current();
      if (Number.isFinite(seconds) && seconds > 0 && !reward && !frozenCompletion)
        elapsed = Math.min(7200, elapsed + seconds);
    },
    progress,
    complete(): Promise<ReadingReward> {
      current();
      if (reward) return Promise.resolve(reward);
      if (completion) return completion;
      if (page !== options.pageCount) return Promise.reject(new Error("READING_NOT_FINISHED"));
      frozenCompletion ??= CompleteLogRequest.parse({
        pagesRead: page,
        secondsSpent: Math.min(7200, Math.floor(elapsed)),
      });
      completion = (async () => {
        // The API rejects completion before the final progress write has committed.
        await progress();
        const result = await open();
        current();
        const value = await options.api.completeLog(
          result.logId,
          CompleteLogRequest.parse(frozenCompletion),
        );
        current();
        reward = value;
        return value;
      })().catch((error) => {
        completion = undefined;
        throw error;
      });
      return completion;
    },
  };
}

/** The server's pagesRead is its monotonic furthest page, not a client bookmark. */
export function readingResume(logs: ReadingLog[], bookId: number, mode: "read" | "listen") {
  const latest = logs
    .filter((log) => log.bookId === bookId && log.mode === mode)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt) || b.id - a.id)[0];
  // Never resurrect an old unfinished session after a newer completed reread.
  return latest && !latest.completed ? latest : undefined;
}

/** No answer key is available to the device. Only the server can grade or grant coins. */
export function createQuizFlow(options: {
  payload: QuizQuestionsPayload;
  attemptKey: string;
  submit: (input: SubmitQuizAttemptRequest, attemptKey: string) => Promise<QuizAttemptResult>;
  now?: () => number;
  isCurrent?: () => boolean;
}) {
  const now = options.now ?? Date.now;
  const started = now();
  const answers = new Map<number, number[]>();
  let frozen: SubmitQuizAttemptRequest | undefined;
  let result: QuizAttemptResult | undefined;
  let pending: Promise<QuizAttemptResult> | undefined;
  const current = () => {
    if (options.isCurrent && !options.isCurrent()) throw new Error("QUIZ_SCOPE_CHANGED");
  };
  return {
    choose(questionId: number, choiceIds: number[]) {
      current();
      if (frozen) throw new Error("QUIZ_ALREADY_SUBMITTED");
      const question = options.payload.questions.find((entry) => entry.id === questionId);
      if (
        !question ||
        !choiceIds.length ||
        new Set(choiceIds).size !== choiceIds.length ||
        choiceIds.some((id) => !question.choices.some((choice) => choice.id === id))
      )
        throw new Error("INVALID_CHOICE");
      if (question.type === "true_false" && choiceIds.length !== 1)
        throw new Error("INVALID_CHOICE");
      answers.set(questionId, [...choiceIds]);
    },
    submit(): Promise<QuizAttemptResult> {
      current();
      if (result) return Promise.resolve(result);
      if (pending) return pending;
      if (!frozen) {
        if (
          !options.payload.questions.length ||
          options.payload.questions.some((question) => !answers.has(question.id))
        )
          return Promise.reject(new Error("QUIZ_INCOMPLETE"));
        frozen = SubmitQuizAttemptRequest.parse({
          quizId: options.payload.quiz.id,
          answers: options.payload.questions.map((question) => ({
            questionId: question.id,
            choiceIds: answers.get(question.id),
          })),
          durationSec: Math.max(0, Math.min(3600, Math.floor((now() - started) / 1000))),
        });
      }
      pending = options
        .submit(SubmitQuizAttemptRequest.parse(frozen), options.attemptKey)
        .then((value) => {
          current();
          result = QuizAttemptResult.parse(value);
          return result;
        })
        .catch((error) => {
          pending = undefined;
          throw error;
        });
      return pending;
    },
  };
}

export function routeBookId(value: string | string[] | undefined) {
  const input = Array.isArray(value) ? value[0] : value;
  const number = Number(input);
  return input &&
    /^\d+$/.test(input) &&
    Number.isSafeInteger(number) &&
    number > 0 &&
    number <= 2_147_483_647
    ? number
    : null;
}
export function scoreStars(score: number) {
  return score >= 100 ? 3 : score >= 70 ? 2 : score > 0 ? 1 : 0;
}
