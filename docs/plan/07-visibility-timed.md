# Step 7 — Hidden content, sharing with batches, timed quizzes

Goal: instructors decide what a batch sees and when: hidden content shared on demand, and quizzes with a time window.

## Scope

### Assignments

- Instructor action on any item ("Share with batch…"): pick batches, kind `share` (makes a hidden item visible to the batch, or highlights a public one as "assigned") or `timed` (quizzes only), optional due date.
- Students see assigned items in an "Assigned to you" strip on Home and in each section, with due dates. Hidden items appear only through assignments; direct links to hidden items show "not shared with you" unless an assignment exists.
- Instructors see all content including hidden items, marked with a badge.

### Timed quizzes

- Settings: opens at, closes at, optional duration (e.g. 20 minutes from the moment the student starts, capped at the close time), results release (`immediately`, `after close`, `manual`), one attempt or several.
- Students see a countdown before opening; once started, a timer; at time-out the attempt is submitted automatically with what's answered.
- Rules: `attempts` with `mode: timed` are accepted only inside the window (server time) and only for members of the assignment's batch.
- After close, the instructor's results view re-scores every attempt from the stored answers with the key file, so client-side scores can't be faked. Results per question (answer distribution) and per student.
- Released results: students see their review and the batch's per-question distribution.

### Revisit

- Timed attempts appear in "My quizzes" history; the review unlocks according to the release setting.

## As built

- Assignments live under the batch (`batches/{batchId}/assignments/{id}`), so the rules check membership from the path; details in [architecture.md](../architecture.md#assignments-and-timed-quizzes).
- One attempt is enforced with a fixed attempt id; several attempts are allowed per assignment when the instructor chooses so, and the results page uses each student's latest one.
- The batch's per-question distribution reaches students only when the instructor publishes it from the results page (students can't read each other's attempts); publishing also releases `manual` results.

## Acceptance

- A hidden quiz is invisible to a batch until shared, then visible only to that batch (e2e with two batches).
- A timed quiz can't be submitted after its window (rules test with a mocked clock) and auto-submits at time-out.
- The instructor's re-scored results match the expected scores for a fixture of answers.
