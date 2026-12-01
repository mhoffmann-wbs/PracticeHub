# Step 4 — Progress tracking core

Goal: one progress API every section uses, writing cheaply to Firestore, with a first "My progress" page for students and a first batch table for instructors.

## As built

- `src/data/progress.ts`: `useItemProgress(key, type)` (mounting records the item as opened; `report(change)`, `flush()`, `record` = the item's summary line), `useActiveTime(onTime)`, `useProgressSummary()` (the signed-in student's summary, live), `useSummaries(uids)` (instructors). Pure parts with unit tests: `progressQueue.ts` (merge changes; first write at once, then at most one per item per 30 s; flush on demand, on hiding the tab and on `pagehide`) and `activeTime.ts`.
- Item and summary are written in one batch write. Explicit actions (marking done) flush at once, so the UI reflects them immediately via Firestore's local cache.
- No `progressPercent` registry hook yet: each section's page reports its own percentage. The hook can come when the dashboard needs to recompute percentages.
- Material: percentage = how far down the page the student scrolled (steps of 10, at most 90); done when the end of the page comes into view after 10 s on the page, or with "Mark as done" (which can be undone).
- Views: "Progress" page (nav entry for everyone signed in), status badges on catalog cards, and a progress table on the instructor's batch page (one summary read per member, live).
- Account deletion and data export include progress items and the summary (deletion in chunks of 450 operations).
- Offline: tested by marking material done while the browser is offline; the write is synced when it is back online.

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
