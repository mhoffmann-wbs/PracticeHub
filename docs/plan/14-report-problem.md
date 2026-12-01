# Step 14 — Report a problem

Goal: students flag wrong or unclear questions, cards and tasks; instructors fix them through the normal PR flow.

## Scope

- A flag button on every question (in review and after answering), card (after flipping) and warmup task. Dialog: category (wrong answer, unclear, typo, broken code/dataset, other) and a message. Writes `reports/{id}` with content key, item id, the content's build version, uid and display name.
- Rate limit: 10 reports per student per day (rules: counter in `users/{uid}`).
- Instructor "Reports" inbox: grouped by item, newest first, status (open, fixed, won't fix) with a reply that the reporter sees in their notifications list; "Open in editor" jumps to the item with the reported question selected; publishing a fix can mention the report ids in the PR body.
- Badge count on the instructor's navigation entry.

## Acceptance

- A report made in a quiz appears in the inbox, links to the question in the editor, and the reporter sees the status change.
