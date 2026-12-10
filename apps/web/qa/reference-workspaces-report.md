# Teacher and school reference workflows — QA

The expanded workspaces use one synthetic, in-memory domain store. They are functional previews of classroom workflows; they do not write to the production API, change an authentication account, issue working credentials, activate paid access or credit real rewards.

## Implemented route scope

All routes retain EN/RU/KY through the public `?lang=` convention. The shared panel shell owns role navigation. Nested workspace routes render inside their role layout.

| Teacher route | Current flow |
| --- | --- |
| `/dashboard` | Selected-class overview, library shortcuts, assignments and reading activity |
| `/dashboard/classes` | Owned class cards and class-detail links |
| `/dashboard/classes/:id` | Class roster and class workflow tabs; `?tab=settings` edits the owned class name, grade and language |
| `/dashboard/students` | Class/group/search filters, selection, synthetic parent/PIN readiness indicators, import preview/confirmation, join-request decisions and login-card preview |
| `/dashboard/reading` | Selected-class reading activity |
| `/dashboard/assignments` | Class assignments, creation and editing; class or individual student targeting |
| `/dashboard/assignments/:id` | Per-student completion and quiz results |
| `/dashboard/quizzes` | Assignment and activity quiz results, with book filtering |
| `/dashboard/library` | Search, language and level filters; book preview and assignment creation |
| `/dashboard/reports` | Shared period/class/breakdown reporting and CSV/JSON downloads |
| `/dashboard/profile` | Demo profile editing; optional password-form validation with fields cleared afterward |

Teacher query parameters include `class`, `book`, `q` and the class-settings `tab`. Group labels are teacher UI state; they are not new shared API fields. The class roster includes scoped week/month reading points and pending join-request decisions; a separate leaderboard route is not needed.

| School route | Current flow |
| --- | --- |
| `/deputy-dashboard` | Six aggregate metrics, class reading comparisons, recent activity and quick links |
| `/deputy-dashboard/teachers` | Teacher search, add/edit forms and assigned-class counts |
| `/deputy-dashboard/teachers/:id` | Teacher contact summary and links to assigned classes |
| `/deputy-dashboard/manage` | Alias for teacher management |
| `/deputy-dashboard/classes` | Class search, teacher filter, class detail and edit actions |
| `/deputy-dashboard/classes/create` | Class creation with teacher and reading-language selection; `/classes/new` is an alias |
| `/deputy-dashboard/classes/:id` | Reading summary, teacher assignment, searchable roster and removal of an empty class without assignments |
| `/deputy-dashboard/school-report` | Reports with period, teacher and class filters; date/weekday/category/class/teacher breakdowns; CSV/JSON downloads |
| `/deputy-dashboard/reports` | Alias for school reports |
| `/deputy-dashboard/school-subscription` | Owned-class code validation and class/school plan preview without payment or activation |
| `/deputy-dashboard/subscription` | Alias for subscription preview |
| `/deputy-dashboard/profile` | Demo name/email/language editing and read-only role/school context |

## Contract use and integration boundaries

Named requests are parsed from `@linooks/contracts`: `CreateClassRequest`, `ImportStudentsRequest`, `PasswordCardsRequest`, `CreateAssignmentRequest`, `ReportRequest`, `RedeemCodeRequest` and `ChangePasswordRequest`. Responses and fixtures use `ClassRoom`, `TeacherProfile`, `StudentEnrollment`, `ClassJoinRequest`, `Assignment`, `AssignmentKidStatus`, `AuthUser`, `BookSummary`, `TeacherDashboardStats`, `SchoolStats`, `ReportResult` and `Leaderboard`.

The mock forms for unspecified writes derive their shape from existing schemas: teacher details use `TeacherProfile.pick(...)`, profile details use `AuthUser.pick(...)`, class editing uses `CreateClassRequest.partial()` and assignment editing uses `CreateAssignmentRequest.partial()`. These derived shapes do not establish new backend endpoints or modify shared contracts.

Known integration gaps remain explicit:

- The teacher dashboard DTO has no corresponding dashboard endpoint in the frozen API document.
- Join-request listing lacks a GET endpoint; approval/rejection endpoints exist.
- Teacher invitation/creation lacks a named request schema. Teacher editing, class editing/removal, student unlinking and adult profile writes are not finalized API operations.
- Teacher student activity must not call parent-only child history/stat endpoints. A teacher-scoped backend operation is still needed.
- The documented leaderboard endpoint is child-only. The synthetic adult-domain leaderboard does not impersonate a child.
- Report requests/results are defined, but these screens currently aggregate local synthetic events rather than call a report service.
- Subscription preview uses no checkout request and creates no paid subscription. The contract's required price placeholder is not displayed as a real price.

## Data consistency and privacy

- `WorkspaceProvider` creates one store for the mounted demo. Factories isolate separate sessions; no server-global mutable singleton or child-data localStorage is used.
- All fixture people, schools and events are invented. No live reference-site identities, usernames, emails, PINs or child records were copied.
- Numeric teacher-profile IDs are distinct from UUID authentication-user IDs. Scopes are evaluated against the actor's school and owned classes.
- Imports validate the complete request and duplicate usernames before mutation. Join approval is single-use. Password-card preview only accepts students from the owned class and contains no working password or PIN.
- Assignment creation rejects missing/foreign targets, duplicate student IDs and quiz-required books without a quiz. Book/target replacement on an existing assignment is rejected to preserve completion history.
- Profile parsing strips unrelated fields and cannot change UUID, role or school. Teacher profile updates synchronize the school's teacher list. Password form values are not retained in the store.
- Workspace book summaries use the same four-page preview metadata as the child reader. Activity page positions stay within that preview. Books without quizzes receive no synthetic quiz scores, including assignment completion records.
- School/teacher summaries and reports derive from the same activity and roster data. Reports count distinct active readers and calculate quiz averages from actual matching scores. The fixed synthetic snapshot ends on **7 December 2026**; today/week/month refer to that snapshot, not live account activity.
- CSV downloads preserve KY/RU text using UTF-8 BOM, escape quotes/newlines and neutralize spreadsheet-formula prefixes. Downloads are actual local Blob files; temporary object URLs are revoked.
- Hard reloads or remounting the workspace reset demo changes. There is no claim of durable account storage, payment, credential issuance or real coin rewards.

## Automated verification at source freeze

| Check | Result |
| --- | --- |
| Web unit suite (`tsx --test src/i18n/*.test.ts src/mocks/*.test.ts src/lib/*.test.ts`) | **48/48 passed** |
| Web TypeScript (`tsc --noEmit --project apps/web/tsconfig.json --incremental false`) | **Passed** |
| Biome on the 13 new/updated shared-store and school-workspace files | **Passed** |
| Shared workspace domain/copy coverage | 19 tests covering isolation, mutations, imports, joins, targeting, metadata, reports, leaderboard, profile and CSV safety |

The metadata regression includes all school assignments, including books without quizzes. No UI automation was run by this sub-agent during this task.

## Reference review and brand fidelity

Read-only source references: [Li-Nooks](https://li-nooks.com/), [teacher sign-in](https://li-nooks.com/login), [school sign-in](https://li-nooks.com/login-deputy), [Vooks](https://www.vooks.com/), [Kids A–Z](https://www.kidsa-z.com/ng/). The supplied legacy accounts were inspected in the native browser without changing their data. No login credentials or private reference-site screenshots are stored in this repository.

The legacy teacher portal informed the class-code/roster/daily-reading/assignment structure and three-column desktop overview. The school portal informed teacher/class management, subscription preview and period/category/weekday/class/teacher reports. Vooks informed cover-led discovery and a direct route to a story; Kids A–Z informed the focused student sign-in.

Brand source: the public legacy [stylesheet](https://li-nooks.com/_next/static/css/3d53eb15a98873af.css). Original sky gradient `#16257D → #24339A → #4140B8`, navy `#174D73`, blue `#3DA4DC`, gold `#FFC83D`, white/tint/line tones are restored. Contrast-safe semantic text/action pairs are tested in both themes; bright blue is not used with small white body text.

## Build, HTTP and browser evidence

- Final web and admin production builds passed. Web, admin and UI TypeScript checks passed.
- Web **48/48**, UI SSR **9/9** (using the UI JSX tsconfig), admin **10/10** tests passed.
- Biome checks cover the changed canonical TypeScript/JSON files. Local numbered cloud-sync copies are excluded from compilation/style scanning and were neither edited nor staged.
- [HTTP evidence](reference-http-results.json): **96/96** route/locale responses passed, plus **4/4** expected 404 cases. The checks verify EN/RU/KY HTML language, public canonical/hreflang and noindex on private content routes. `/kid` is the existing public student sign-in and is not a private-content route.
- Source review found and fixed ignored school-header search queries, missing selected-class report context, same-name class/teacher report merging and profile name/email drift between school and teacher views.
- Native Chrome confirmed the expanded teacher workspace renders with original brand colors. Its 1249px view exposed an oversized stacked sidebar; the layout was corrected to three columns from 1024px and a compact class selector below that width.
- **Current browser limitation:** Chrome then became unavailable with `cgWindowNotFound`; the browser access host is also unavailable. The corrected final layout, interactive forms and fresh desktop/tablet/mobile after screenshots still require browser QA. This is not a claim that those final interactions passed. Earlier design-v2 walkthroughs apply to the earlier revision only.
- `screenshots/reference-portals/before_*.png` are local synthetic previews from the preceding v2 revision. They are not live account screenshots. New after images must be captured from the final build after the browser is available; no rendered mockups are substituted for test evidence.
