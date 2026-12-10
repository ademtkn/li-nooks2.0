import "dotenv/config";
import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  ApiError,
  BookDetail,
  BookListQuery,
  BookPage,
  BookSummary,
  CompleteLogRequest,
  Id,
  KidPinRequest,
  KidProfile,
  KidReadingStats,
  LoginRequest,
  LoginResponse,
  OpenLogRequest,
  ProgressRequest,
  QuizAttemptResult,
  QuizAttemptSummary,
  QuizQuestionsPayload,
  ReadingLog,
  SubmitQuizAttemptRequest,
  listResponse,
} from "@linooks/contracts";

type Method = "GET" | "POST" | "PATCH";
let stage = "configuration";

/** Keep bearer credentials, PINs and signed capabilities off curl's command line and logs. */
function request(
  url: URL,
  method: Method = "GET",
  options: { body?: unknown; accessToken?: string; kidId?: number; idempotencyKey?: string } = {},
) {
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
    throw new Error("Unsupported smoke request target");
  }
  const config = [
    "silent",
    "show-error",
    "max-time = 15",
    "connect-timeout = 5",
    'write-out = "\\n%{http_code}"',
    `request = ${JSON.stringify(method)}`,
    `url = ${JSON.stringify(url.href)}`,
    'header = "Accept: application/json"',
    'header = "Accept-Language: en"',
    ...(options.body === undefined ? [] : ['header = "Content-Type: application/json"']),
    ...(options.accessToken
      ? [`header = ${JSON.stringify(`Authorization: Bearer ${options.accessToken}`)}`]
      : []),
    ...(options.kidId ? [`header = ${JSON.stringify(`X-Kid-Id: ${options.kidId}`)}`] : []),
    ...(options.idempotencyKey
      ? [`header = ${JSON.stringify(`Idempotency-Key: ${options.idempotencyKey}`)}`]
      : []),
    ...(options.body === undefined
      ? []
      : [`data-binary = ${JSON.stringify(JSON.stringify(options.body))}`]),
  ];
  const result = spawnSync("curl", ["--config", "-"], {
    input: `${config.join("\n")}\n`,
    maxBuffer: 12 * 1024 * 1024,
    timeout: 20_000,
  });
  if (result.error || result.status !== 0 || !result.stdout) {
    // curl stderr can include URLs; never forward it to the terminal.
    throw new Error("curl smoke request failed");
  }
  const separator = result.stdout.lastIndexOf(0x0a);
  if (separator < 0) throw new Error("Missing HTTP status");
  const status = Number(result.stdout.subarray(separator + 1).toString("ascii"));
  if (!Number.isInteger(status) || status < 100 || status > 599) {
    throw new Error("Invalid HTTP status");
  }
  const body = result.stdout.subarray(0, separator);
  return {
    status,
    bytes: body.length,
    json: (): unknown => (body.length ? JSON.parse(body.toString("utf8")) : undefined),
  };
}

function objectField(value: unknown, field: string): unknown {
  assert.ok(typeof value === "object" && value !== null && !Array.isArray(value));
  return (value as Record<string, unknown>)[field];
}

function smoke(): void {
  if (process.env.NODE_ENV === "production") throw new Error("Development smoke is disabled");
  const base = new URL(
    `${(process.env.API_BASE_URL ?? `http://localhost:${process.env.PORT ?? 3001}/api/v1`).replace(/\/+$/, "")}/`,
  );
  const route = (path: string): URL => new URL(path.replace(/^\//, ""), base);
  const credentials = LoginRequest.parse({
    username: process.env.SEED_USERNAME ?? "synthetic-parent",
    password: process.env.SEED_PASSWORD,
  });
  const pin = KidPinRequest.shape.pin.parse(process.env.SEED_KID_PIN);
  let activeToken: string | undefined;
  try {
    stage = "synthetic parent login";
    const login = request(route("auth/login"), "POST", { body: credentials });
    assert.equal(login.status, 200);
    const session = LoginResponse.parse(login.json());
    assert.equal(session.user.role, "parent");
    assert.equal(session.user.email, "synthetic@example.invalid");
    activeToken = session.accessToken;
    const authenticated = { accessToken: session.accessToken };

    stage = "book filters and list";
    const query = BookListQuery.parse({
      language: "en",
      level: "L1",
      q: "Friends of the Cloud",
      page: 1,
      perPage: 20,
    });
    const listUrl = route("books");
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) listUrl.searchParams.set(key, String(value));
    }
    const listed = request(listUrl, "GET", authenticated);
    assert.equal(listed.status, 200);
    const catalog = listResponse(BookSummary).parse(listed.json());
    assert.ok(catalog.data.length > 0);
    assert.ok(
      catalog.data.every(
        (book) =>
          book.languageCode === "en" && book.levelCode === "L1" && book.status === "published",
      ),
    );
    const book = catalog.data.find((entry) => entry.title === "Friends of the Cloud");
    assert.ok(book);

    stage = "synthetic child list";
    const children = request(route("kids?page=1&perPage=100"), "GET", authenticated);
    assert.equal(children.status, 200);
    const profiles = listResponse(KidProfile).parse(children.json());
    const kid = profiles.data.find((profile) => profile.name === "Synthetic Reader A");
    assert.ok(kid);

    stage = "child PIN gate";
    const unlocked = request(route("auth/kid"), "POST", {
      ...authenticated,
      body: KidPinRequest.parse({ kidId: kid.id, pin }),
    });
    assert.equal(unlocked.status, 204);
    assert.equal(unlocked.bytes, 0);
    const childContext = { ...authenticated, kidId: kid.id };

    stage = "book detail and pages";
    const detailResponse = request(route(`books/${book.id}`), "GET", childContext);
    assert.equal(detailResponse.status, 200);
    const detail = BookDetail.parse(detailResponse.json());
    assert.equal(detail.author?.name, "Synthetic Story Studio");
    assert.equal(detail.publisher, "Synthetic Li-Nooks Lab");
    const pagesResponse = request(route(`books/${book.id}/pages`), "GET", childContext);
    assert.equal(pagesResponse.status, 200);
    const pages = BookPage.array().parse(objectField(pagesResponse.json(), "pages"));
    assert.equal(pages.length, detail.pageCount);
    assert.ok(pages.length > 0 && pages.every((page, index) => page.position === index + 1));

    stage = "signed private media";
    const mediaUrl = new URL(pages[0].imageUrl);
    const gateway = new URL(process.env.MEDIA_BASE_URL ?? `${base.href}media`);
    const loopback = new Set(["localhost", "127.0.0.1", "[::1]"]);
    assert.ok(
      mediaUrl.origin === gateway.origin ||
        (loopback.has(mediaUrl.hostname) &&
          loopback.has(gateway.hostname) &&
          mediaUrl.port === gateway.port &&
          mediaUrl.protocol === gateway.protocol),
    );
    assert.ok(mediaUrl.pathname.startsWith(`${gateway.pathname.replace(/\/+$/, "")}/`));
    const signature = mediaUrl.searchParams.get("signature");
    assert.ok(signature && /^[a-f0-9]{64}$/.test(signature));
    const expires = Number(mediaUrl.searchParams.get("expires"));
    assert.ok(Number.isSafeInteger(expires) && expires > Math.floor(Date.now() / 1_000));
    const image = request(mediaUrl);
    assert.equal(image.status, 200);
    assert.ok(image.bytes > 0);
    const tampered = new URL(mediaUrl);
    tampered.searchParams.set(
      "signature",
      `${signature[0] === "a" ? "b" : "a"}${signature.slice(1)}`,
    );
    const rejected = request(tampered);
    assert.equal(rejected.status, 403);
    assert.equal(ApiError.parse(rejected.json()).error.code, "FORBIDDEN");

    stage = "open reading log";
    const opened = request(route("logs/open"), "POST", {
      ...childContext,
      body: OpenLogRequest.parse({ kidId: kid.id, bookId: book.id, mode: "read", source: "web" }),
    });
    assert.equal(opened.status, 201);
    const logId = Id.parse(objectField(opened.json(), "logId"));

    stage = "reading progress";
    const progressed = request(route(`logs/${logId}/progress`), "PATCH", {
      ...childContext,
      body: ProgressRequest.parse({ lastPage: detail.pageCount, secondsSpent: 60 }),
    });
    assert.equal(progressed.status, 204);
    assert.equal(progressed.bytes, 0);

    stage = "transactional reading reward";
    const completed = request(route(`logs/${logId}/complete`), "POST", {
      ...childContext,
      body: CompleteLogRequest.parse({ pagesRead: detail.pageCount, secondsSpent: 60 }),
    });
    assert.equal(completed.status, 200);
    const reward = QuizAttemptResult.pick({
      pointsEarned: true,
      coinsEarned: true,
      newBadges: true,
    }).parse(completed.json());
    const completionAgain = request(route(`logs/${logId}/complete`), "POST", {
      ...childContext,
      body: CompleteLogRequest.parse({ pagesRead: detail.pageCount, secondsSpent: 60 }),
    });
    assert.equal(completionAgain.status, 200);
    assert.equal(objectField(completionAgain.json(), "coinsEarned"), reward.coinsEarned);

    stage = "server quiz evaluation and replay";
    const quizResponse = request(route(`books/${book.id}/quiz`), "GET", childContext);
    assert.equal(quizResponse.status, 200);
    const quiz = QuizQuestionsPayload.parse(quizResponse.json());
    assert.ok(!JSON.stringify(quizResponse.json()).match(/is_correct|isCorrect/));
    const submission = SubmitQuizAttemptRequest.parse({
      quizId: quiz.quiz.id,
      // Only this trusted synthetic seed graph uses its first choice as the correct test fixture.
      answers: quiz.questions.map((question) => ({
        questionId: question.id,
        choiceIds: [question.choices[0].id],
      })),
      durationSec: 12,
    });
    const attemptOptions = { ...childContext, body: submission, idempotencyKey: randomUUID() };
    const attempt = request(route("quiz-attempts"), "POST", attemptOptions);
    assert.equal(attempt.status, 200);
    const result = QuizAttemptResult.parse(attempt.json());
    assert.equal(result.scorePercent, 100);
    assert.equal(result.passed, true);
    assert.equal(result.correctCount, quiz.questions.length);
    const replay = request(route("quiz-attempts"), "POST", attemptOptions);
    assert.equal(replay.status, 200);
    const replayResult = QuizAttemptResult.parse(replay.json());
    assert.equal(replayResult.attemptId, result.attemptId);
    assert.equal(replayResult.coinsEarned, result.coinsEarned);
    const attempts = request(
      route(`kids/${kid.id}/quiz-attempts?perPage=100`),
      "GET",
      authenticated,
    );
    assert.equal(attempts.status, 200);
    assert.ok(
      listResponse(QuizAttemptSummary)
        .parse(attempts.json())
        .data.some((entry) => entry.id === result.attemptId),
    );
    const afterKids = request(route("kids?perPage=100"), "GET", authenticated);
    assert.equal(afterKids.status, 200);
    const updatedKid = listResponse(KidProfile)
      .parse(afterKids.json())
      .data.find((entry) => entry.id === kid.id);
    assert.equal(updatedKid?.coins, kid.coins + reward.coinsEarned + result.coinsEarned);

    stage = "reading history and statistics";
    const historyResponse = request(
      route(`kids/${kid.id}/logs?page=1&perPage=100`),
      "GET",
      childContext,
    );
    assert.equal(historyResponse.status, 200);
    const history = listResponse(ReadingLog).parse(historyResponse.json());
    const log = history.data.find((entry) => entry.id === logId);
    assert.ok(log?.completed && log.pagesRead === detail.pageCount && log.bookId === book.id);
    const statsResponse = request(route(`kids/${kid.id}/stats`), "GET", childContext);
    assert.equal(statsResponse.status, 200);
    const stats = KidReadingStats.parse(statsResponse.json());
    assert.ok(stats.booksRead >= 1 && stats.pagesRead >= detail.pageCount);

    stage = "logout";
    const loggedOut = request(route("auth/logout"), "POST", { ...authenticated, body: {} });
    assert.equal(loggedOut.status, 204);
    activeToken = undefined;
    const revoked = request(route("auth/me"), "GET", authenticated);
    assert.equal(revoked.status, 401);
    ApiError.parse(revoked.json());
    process.stdout.write(
      "curl content smoke passed: login, books, PIN, signed media/tamper, reading reward/replay, server quiz/replay, coin balance, history/stats and logout.\n",
    );
  } finally {
    if (activeToken) {
      try {
        request(route("auth/logout"), "POST", { accessToken: activeToken, body: {} });
      } catch {
        // Best-effort cleanup; no credentials or response data are logged.
      }
    }
  }
}

try {
  smoke();
} catch {
  process.stderr.write(
    `curl content smoke failed at ${stage}; check the API and synthetic SEED_USERNAME/SEED_PASSWORD/SEED_KID_PIN.\n`,
  );
  process.exitCode = 1;
}
