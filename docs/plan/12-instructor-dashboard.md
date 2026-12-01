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

## Acceptance

- With an emulator seed of 30 students and realistic progress, the overview loads with ≤ 35 document reads.
- Weak-topic numbers match a hand-computed fixture.
- CSV export opens correctly in Excel and Google Sheets (UTF-8 with BOM, semicolon option for German Excel).
