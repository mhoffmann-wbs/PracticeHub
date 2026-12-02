# Step 14 — Report a problem

Goal: students flag wrong or unclear questions, cards and tasks; instructors fix them through the normal PR flow.

## Scope

- A flag button on every question (in review and after answering), card (after flipping) and warmup task. Dialog: category (wrong answer, unclear, typo, broken code/dataset, other) and a message. Writes `reports/{id}` with content key, item id, the content's build version, uid and display name.
- Rate limit: 10 reports per student per day (rules: counter in `users/{uid}`).
- Instructor "Reports" inbox: grouped by item, newest first, status (open, fixed, won't fix) with a reply that the reporter sees in their notifications list; "Open in editor" jumps to the item with the reported question selected; publishing a fix can mention the report ids in the PR body.
- Badge count on the instructor's navigation entry.

## As built

- **Where**: the flag button shows under quiz questions once answered (in the player with feedback per question, in the review after submitting, on the attempt page and for revealed live questions), under flashcards once flipped (study and browse), and under every SQL and Python warmup task. Only for library content (not students' own quizzes and packs) and only when signed in.
- **Report**: `reports/{id}` with content key, item id, the item's text at the time (`excerpt`), category, message, catalog version, uid, display name, status `open`, `reply` and server times. The dialog requires a category, and a message for "other".
- **Rate limit**: the counter is its own document, `users/{uid}/limits/reports` (window start, count, last report id), so the profile's strict field list stays as it was. Report and counter go in one transaction; the rules tie each to the other. The window is 24 hours from its first report, not a calendar day.
- **Inbox** (`/reports`): open reports, or the last 100 answered ones; grouped by item, newest first; reporter's name and "content changed since" when the catalog version differs. Status and reply per report. "Open in editor" passes `?item=` (the quiz and pack editors highlight and focus the question or card, the warmup editor selects the task's heading in its Markdown) and `?reports=` (every open report on that question), which the publish dialog lists in the pull request body.
- **Notifications**: the reporter's session listens to their 30 most recently changed reports. "Your reports" (`/reports/mine`, in the account menu once they've reported something) shows status and reply; answers since the last visit are counted on the avatar and the menu entry.
- **Badge**: `Section.nav.badge` (light component) shows the open count from `session.openReports`, which the session keeps for instructors only.
- Student data: reports and the counter are in "Download my data" and deleted with the account.

## Acceptance

- A report made in a quiz appears in the inbox, links to the question in the editor, and the reporter sees the status change.

Covered by `tests/e2e/reports.spec.ts` (desktop and phone), `tests/rules/reports.rules.test.ts` and `src/data/reportModel.test.ts`.
