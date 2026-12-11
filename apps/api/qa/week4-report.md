# Week 4 — API integration QA

This report records the root agent's verification on 10 December 2026. All test accounts, children, books and events used for the integration checks are synthetic. Passwords, PINs, bearer tokens, refresh tokens and private local credential files are excluded from this report and repository evidence.

## Automated and runtime checks

| Check | Observed result |
| --- | --- |
| API unit suite | **299/299 passed** |
| API integration suite | **56/56 passed across 5 suites** |
| Drizzle migration `0002` | **Passed** |
| API production build | **Passed** |
| API typecheck | **Passed** |
| Monorepo typecheck | **6 packages passed; 7 tasks completed** |
| Docker development services | **Healthy** |
| Live API at `http://localhost:3001/api/v1/health` | **Healthy** |
| Direct HTTP reading → quiz → balance/replay flow | **Passed** |
| Signed-media cross-origin response policy | **Unit and real HTTP header checks passed** |

The HTTP flow exercises real parent authentication and owned child context, book pages, reading open/progress/completion, quiz submission, server rewards and balance/replay behavior. Quiz answers and rewards are evaluated by the API; the client sends question/choice IDs and duration. Idempotent submission replay returns the original result rather than issuing duplicate rewards.

The web client's independent real-network smoke used synthetic Reader A (child 13) and EN book 21: four returned pages, reading progress/completion, quiz attempt 26 and same-key replay. The observed server responses were 2 reading coins, a 100% quiz score and 5 quiz coins. These values describe that test fixture and are not reward constants calculated in the web client. The separate Reader B native-browser walkthrough reached the reader; its final browser completion/result was not verified.

## Seed and store evidence

[Seed concurrency evidence](week4-seed-check.json) records:

- **2 concurrent seed runs** completed.
- **3 free + 13 paid** original avatar assets were available.
- Duplicate avatar rows: **0**.
- Duplicate quiz rows: **0**.
- Duplicate badge rows: **0**.

The [admin proxy HTTP evidence](week4-admin-proxy-results.json) contains **9 passing checks**: API-backed admin sign-in without token bodies and with HttpOnly cookies; the 16 unique original assets; create; update; archive with 204; archive persistence after reload; two concurrent expired-access requests sharing the same rotated session; bridge logout; and upstream-session revocation confirmed by 401. These are direct HTTP checks. They do not establish that the final admin browser interaction or an admin browser walkthrough passed.

## Browser boundary and remaining proof

The root's native Chrome journey reached parent sign-in → synthetic Reader B selection and PIN → connected home → book 21 → reader. Initial image rendering was blocked by the media route's same-origin resource policy across web port 3000 and API port 3001. The root corrected the media-controller response policy and verified it by unit test and real HTTP header inspection. Final browser confirmation after that correction is still pending.

Native browser access subsequently failed with `cgWindowNotFound`; accessibility-tree recovery and the separate browser access host were unavailable. No Selenium-based completion is claimed. A user text request about restoring access is pending.

The web API-mode production build, **74 web tests** and [33 HTTP route/language checks](week4-web-http-results.json) passed. The [web integration report](https://github.com/ademtkn/li-nooks2.0/blob/ai/codex-web/week4-reader-api/apps/web/qa/week4-api-integration.md) separates those automated/network results from the unfinished final browser workflow. Only a [before reader screenshot](https://github.com/ademtkn/li-nooks2.0/blob/ai/codex-web/week4-reader-api/apps/web/qa/screenshots/week4/before_reader_mobile.png) is currently available; there is no current after screenshot. The root owns PR proof references, final UI QA and release approval handoff.
