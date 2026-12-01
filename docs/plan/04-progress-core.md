# Step 4 — Progress tracking core

Goal: one progress API every section uses, writing cheaply to Firestore, with a first "My progress" page for students and a first batch table for instructors.

## Scope

### Progress API (`src/data/progress.ts`)

- `useItemProgress(contentKey)` returns the stored record and functions `markOpened()`, `report({ percent, score?, maxScore?, details? })`, `markCompleted()`.
- Sections compute their own percentage through the registry's `progressPercent(item, record)`; definitions:
  - material: 100 % when scrolled to the end or marked done;
  - quiz: questions answered / questions (excluding info slides); completed on submission;
  - flashcards: cards with a learned state / cards (step 9 defines "learned");
  - warmup: tasks solved (or marked done for unchecked tasks) / tasks.
- `details` holds per question/card/task data (answered, correct, attempts) used later for weak topics.
- Writes are debounced (≤ 1 per item per 30 s, flushed on `visibilitychange`/`pagehide`) and update `progress/{uid}/items/{contentKey}` and the `summaries/{uid}` map entry in one batched write. Firestore offline persistence is enabled so practice continues without connection.

### Time tracking

- `useActiveTime(contentKey)`: counts seconds while the tab is visible and the user interacted within the last 60 s; flushed with progress writes. Shown to students as approximate.
- `lastActiveAt` per item and per user (in the summary).

### Views

- Student "My progress": per section, items opened/completed with percentage bars, total time, last activity; links back into the items. Progress chips (not started / in progress / done) appear on every catalog card.
- Instructor batch table (first version): students × sections with completion counts and last activity, from `summaries/` only. Step 12 extends it.

## Acceptance

- Opening and finishing a material page shows up in "My progress" and in the instructor table, with at most two writes per minute per student in the emulator's request log.
- Offline: progress made while offline is written when the connection returns (e2e with the emulator stopped and restarted).
- Unit tests for debouncing and the active-time counter (fake timers).
