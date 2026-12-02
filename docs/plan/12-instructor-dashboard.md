# Step 12 — Instructor dashboard

Goal: instructors see at a glance how each batch and each student is doing, and where they struggle.

## Scope

All views read `summaries/{uid}` for the batch (one document per student) and load item details or attempts only when drilling down.

- **Batch overview**: students × content matrix (rows students, columns items grouped by section, cells coloured by percentage, with score where it exists), filters by section, course, topic, assigned only, date range; sort by activity, completion, score. Totals per student (completion %, time, last active, streak) and per item (opened, completed, average score).
- **Student page**: timeline of activity, items in progress and completed, quiz attempts with scores, flashcard packs with learned/due counts, warmup tasks solved and solutions viewed, time per section, weak topics.
- **Item page**: for a quiz, per-question correctness and answer distribution across the batch (from attempts); for a pack, hardest cards (most "Again" ratings); for a warmup, tasks with most failed checks and solution views.
- **Weak topics**: per batch and per student, correctness and completion aggregated by topic tag (question-level `topics` overrides), shown as a ranked list and a topic × student heatmap; links to content tagged with that topic to assign as follow-up.
- **Inactive students**: list of students without activity for N days.
- **Export**: CSV of the overview and of quiz results.
- Charts follow the project's design tokens, readable in both themes and with text alternatives.

## As built

- **Reads**: the overview of the seeded class of 30 loads from 31 documents (30 summaries and a member count), plus the batch and its assignments, which the page reads anyway. That works because summaries now carry the student's batch ids and name, kept up to date by the student's own session; see [architecture.md](../architecture.md#instructor-dashboard). When the summary query and the member count disagree, the dashboard falls back to reading the members.
- **Views as routes**: Overview, Weak topics and Members & passwords are separate routes under `/batches/<id>`, so the overview never reads join codes or members. A new batch opens on Members & passwords (nothing to see in the overview yet).
- **Streaks** aren't in the totals yet: they arrive with step 13. "Last active" is the newest item's activity.
- **Weak topics by question** read every quiz attempt of the batch, so they load only when asked ("Use question-level results"); without them, correctness comes from item scores. Heatmap: students × topics with a scored result.
- **Hardest cards** rank by FSRS lapses ("Again" on a card already learned), as the review state keeps no count of "Again" ratings during learning.
- **Date range** filters by each item's last activity ("progress made in this period"), as summaries keep no history.
- **Per-type parts** come from the sections through a new hook, `SectionContentType.dashboard` (quizzes, flashcards, warmups); material needs none.
- **CSV**: a shared `CsvExport` control with the separator choice; quiz results can now also be exported from timed-assignment results.

## Acceptance

- With an emulator seed of 30 students and realistic progress, the overview loads with ≤ 35 document reads: 31 (the e2e test checks the count the page shows).
- Weak-topic numbers match a hand-computed fixture (`src/sections/batches/dashboard/model.test.ts`).
- CSV export opens correctly in Excel and Google Sheets (UTF-8 with BOM, semicolon option for German Excel): the format is unit-tested and the e2e test checks the downloaded file; not yet opened in Excel by hand.
