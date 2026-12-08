# Design v2 — Web QA

Date: 2026-12-09 · Real Chrome via Playwright · Local production build on port 3000.

- Route/locale/viewport matrix: **117/117 passed** (13 routes × EN/RU/KY × 390/768/1440px).
- Accessibility: **29 axe scans, 0 violations**, using WCAG 2 A/AA and 2.1 AA tags. Includes reader page controls and quiz feedback/result states.
- Public pages: .com canonical and EN/RU/KY/x-default alternates checked. Child/panel private routes: noindex checked.
- Every route: one meaningful h1, correct document language, no horizontal page overflow and no uncaught browser exception.

## Child flow

- PASS: /kid → home → book1 → reader tap zones / controls / keyboard → quiz1 → 100%, three stars, 10 demo coins, badge
- PASS: quiz exit modal Escape closes and returns keyboard focus to its trigger
- PASS: a book without a quiz returns the child-safe 404

## Evidence

- [after_kid_mobile.png](screenshots/design-v2/after_kid_mobile.png)
- [after_teacher_mobile.png](screenshots/design-v2/after_teacher_mobile.png)
- [after_school_mobile.png](screenshots/design-v2/after_school_mobile.png)
- [after_kid_desktop.png](screenshots/design-v2/after_kid_desktop.png)
- [after_reader_desktop.png](screenshots/design-v2/after_reader_desktop.png)
- [after_quiz_desktop.png](screenshots/design-v2/after_quiz_desktop.png)
- [after_teacher_desktop.png](screenshots/design-v2/after_teacher_desktop.png)
- [after_school_desktop.png](screenshots/design-v2/after_school_desktop.png)
- [after_reader_mobile.png](screenshots/design-v2/after_reader_mobile.png)
- [after_quiz_mobile.png](screenshots/design-v2/after_quiz_mobile.png)

## Findings

Closed: two h1 headings on teacher/school login pages. Promotional heading changed to h2; all 18 auth locale/viewport checks now pass.
No failing checks remain.

Initial 99 checks and the child flow passed; only the affected 18 auth checks were rerun after the heading correction. Screenshots contain successful states and loaded visible images.

Only synthetic sample content was used. No account, live reading log, payment or real reward was created.
