# Week 4 — connected child reading and quiz

## Run modes

`NEXT_PUBLIC_USE_API=false` (default in `.env.example`) retains the bundled practice books, mock quiz feedback and existing demo panels. `NEXT_PUBLIC_USE_API=true` connects the child reading journey to `NEXT_PUBLIC_API_URL` (default `http://localhost:3001/api/v1`). These public Next.js variables are build-time configuration: restart development or rebuild production after changing them.

`NEXT_PUBLIC_API_DEMO_USERNAME` is an optional non-secret local test username. Passwords, PINs, JWTs and refresh tokens must never be placed in public environment variables, example files, URLs or browser storage.

The individual gate at `/kid` exposes a local test parent sign-in form in API mode. Sign in, select one of the parent's returned profiles, enter its private PIN and open the connected library. This is a development integration flow, not a claim that production signup/OAuth is implemented. The API remains the authority for ownership and PIN proof.

The second gate is Students & Educators. In mock mode, class code `1111` (also `DEMO2A` for the teacher preview) opens a clearly labelled synthetic profile without a PIN. API mode explicitly states that live class-code authentication is unavailable; it does not invent a school session or silently substitute practice data. No real legacy child identity is used in fixtures.

## Connected journey

1. Parent login (`POST /auth/login`, `LoginRequest` → `LoginResponse`).
2. Owned profiles (`GET /kids`, `ListResponse<KidProfile>`) and PIN proof (`POST /auth/kid`, `KidPinRequest`, 204).
3. Real library IDs from `GET /home` and paginated `GET /books`. API discovery uses supported query fields and server pagination, rather than filtering only a partial downloaded page by unsupported fields.
4. `GET /books/:id` → `BookDetail`; `GET /books/:id/pages` → `{pages: BookPage[]}`. Signed media is used as returned by the server. Expired/unavailable page images offer an explicit page-media reload.
5. The reader opens or resumes the latest unfinished owned read log. `GET /kids/:id/logs` is used to recover an open response lost after commit; in-flight opens are coalesced per tab/child/book.
6. Progress writes are serialized and monotonic (`PATCH /logs/:id/progress`, `ProgressRequest`, 204). Active time excludes background-tab intervals. API mode does not write reading positions to localStorage.
7. Finish writes the last progress and then `POST /logs/:id/complete` with `CompleteLogRequest`. The result is validated through `QuizAttemptResult.pick({pointsEarned, coinsEarned, newBadges})`. No reward is invented by the web client.
8. `GET /books/:id/quiz` → `QuizQuestionsPayload`, followed by `POST /quiz-attempts` → `QuizAttemptResult`. API choices remain neutral after selection. The practice checker is never invoked in API mode; score, coins and badges come only from the submission result.

All available response DTOs and request bodies are parsed using `@linooks/contracts`. The documented response wrappers reuse contract schemas for their contents (`Id` for `logId`; `BookPage.array()` for `pages`); no duplicate domain schema is defined. Quiz metadata/book IDs, question count and ordered page positions are checked before rendering.

## Session, privacy and retries

- Access and refresh tokens live only in the client module's tab memory. The public React snapshot exposes profile/UI state, never credentials. SSR sees a constant signed-out snapshot; private parent data is not fetched or serialized by the server route.
- Requests use bearer access tokens, `X-Kid-Id` for child endpoints, `Accept-Language`, `credentials: omit`, `cache: no-store`, `redirect: error` and `referrerPolicy: no-referrer`. The API CORS policy must permit the configured web origin and `Authorization`, `Content-Type`, `X-Kid-Id`, `Accept-Language`, `Idempotency-Key` headers.
- API query keys include session revision and child ID. Leaving a child/parent context clears connected query cache; a late old-context response cannot overwrite or sign out a new session. Queued reader writes are bound to the original child context and cannot adopt a newly selected profile.
- Password/PIN fields are cleared on submit. Sign-out invokes `/auth/logout` and clears local identity even if the network is unavailable. A delayed old sign-out is bound to its captured login object and cannot clear a newer signed-in parent. A 401 clears identity and shows a visible sign-in-again message; there is no silent mock fallback or hidden refresh loop.
- Each reading controller memoizes its opened log for its lifetime. Acknowledged completion removes only that matching client log-cache entry; an explicit Read Again creates a fresh controller/log rather than PATCHing a completed record. Navigating back to the book and opening it again also obtains a fresh unfinished log.
- A completion retry reuses its original log and frozen completion body. Once its final progress PATCH succeeded, retries skip PATCH: a completed log may reject further progress with 409 after a lost successful-completion response.
- A quiz submission freezes answers, duration and a random `Idempotency-Key` on first send. Retries reuse the exact key/body; answer selection is locked while that submission is pending or retrying. A deliberate new attempt generates a new key. No pending credential/answer queue is persisted across refreshes.
- Loading, empty catalog/profile, network, contract-response, forbidden, not-found and session-expiry states are explicit. Reading can remain visible during a failed progress save; an explicit retry resumes the same operation. Completion success is shown only after the server acknowledges it.
- Full reloads intentionally discard the in-memory login and require sign-in again. Production persistent sessions, OAuth, live class-code login and durable offline queues remain separate integration work.

## Verification

- Full web suite: **74/74 passed** (59 existing + 15 connected-session/reading/copy regressions).
- Full web typecheck: **passed**.
- Biome on the 24 changed/new canonical TS/TSX files: **passed**.
- Tests cover authenticated headers, foreign profile/role rejection, snapshot secrecy, 401 clearing, stale-session responses, contract defaults, correctness-field stripping, explicit network errors, same-key quiz submission, coalesced/lost-response log opening, child-bound queued writes, monotonic progress, background time and lost-completion-response retry with the real API's completed-log PATCH restriction, fresh rereads after completed-log eviction and a delayed-logout/new-login race.
- Real HTTP smoke used the private local credential file without printing or committing its contents. Synthetic Reader A (child ID 13), EN book 21: **4 API pages → log progress → completion (server 2 coins) → quiz attempt 26 (server score 100%, 5 coins) → same-key retry returned the identical result**. Reader B was left for the root browser walkthrough. These are observed synthetic test results, not fixed reward values in the client.
- Root owns production build, browser walkthrough, screenshots and final end-to-end QA. No browser or Git operation was performed by this sub-agent.

## Root QA — final verification and remaining browser evidence

The root agent completed the following checks after the last web source freeze on 10 December 2026:

| Check | Observed result |
| --- | --- |
| Production web build with `NEXT_PUBLIC_USE_API=true` | **Passed** |
| Full web unit suite | **74/74 passed** |
| Monorepo typecheck | **6 packages passed; 7 tasks completed** |
| [Web HTTP sweep](week4-http-results.json) | **33/33 passed** across EN/RU/KY |
| Signed API image cross-origin response policy | **Unit check and real HTTP header check passed** after the media-controller correction |
| [Admin session/store proxy HTTP checks](../../admin/qa/week4-proxy-results.json) | **8/8 passed**; this is HTTP evidence, not a final browser walkthrough |

The HTTP sweep covers the landing page, public `/kid` entry, connected child home/detail/reader/quiz, both adult dashboards, pricing and legal routes. The public `/kid` entry retains its normal canonical/indexing policy; private child content under `/kid/` is noindex. A 200 response or successful build does not by itself verify hydrated UI interactions.

The root's **native Chrome** walkthrough reached parent sign-in → synthetic Reader B selection → PIN proof → connected home → API book 21 → reader. At that point page images were blocked by the API response's same-origin resource policy when embedding media from port 3001 into web port 3000. The root corrected that policy and verified the cross-origin header through unit and real HTTP checks. The corrected media rendering has **not** been confirmed in the final browser build.

The root review also found and closed two client lifecycle defects: reopening an acknowledged completed read could reuse its finished log, and a delayed logout could clear a newer local login. The 74-test result includes the completed-log 409 reread regression, stable completion retries and the delayed-logout/new-login regression. The same-component Read Again path creates a new reading controller. These are source/unit results; a completed final browser reread is not claimed.

**Final visual/browser QA remains blocked.** Native Chrome returned `cgWindowNotFound`; a later native accessibility raise/read could not produce a usable tree. The separate browser access host is also unavailable. A user text request about restoring browser access is pending. No Selenium or replacement browser automation was used to claim completion.

The existing [before reader image](screenshots/week4/before_reader_mobile.png) is a baseline artifact. There is **no current after screenshot** for this delivery. The final browser finish → quiz → result path, the corrected image display, fresh responsive after images and the final admin interaction and refresh-concurrency verification remain pending. The successful direct API/client smoke and HTTP proxy checks above are recorded separately and must not be presented as those browser checks.

API unit/integration, migration, seed-concurrency and live API checks are recorded in the [API Week 4 report](../../api/qa/week4-report.md). The root owns PR state, proof links and final release handoff.
