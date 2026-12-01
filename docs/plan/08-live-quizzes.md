# Step 8 — Live quizzes

Goal: the Mentimeter classroom experience: the instructor drives a quiz on the projector, students answer on their devices, results appear live, optionally with a leaderboard.

## Scope

### Session lifecycle

- Instructor starts a live session from a quiz (with `live` in its modes): picks batches, results mode (`after each question` or `at the end`), leaderboard on/off, speed points on/off, time per question (quiz default, per-question override), anonymous Q&A on/off, reactions on/off.
- `liveSessions/{id}` holds the phase: `lobby` → for each question `open` → `closed` → `revealed` (results shown) → ... → `final` (podium/summary) → `ended`.
- Students in those batches get a "Live now: <quiz>" banner (listener on active sessions for their batches) and join with one click. The lobby shows who joined (display names; hidden-from-leaderboard students show as "Anonymous").
- Late joiners enter at the current question. Reloading rejoins.

### Views

- **Presenter view** (`/#/live/<id>/present`, for the projector): big question, countdown, number of answers, live chart of results when revealed (bar chart for choices, word cloud, scale distribution, ranking average positions, numeric histogram, open-text wall), leaderboard between questions if enabled, floating reactions, Q&A panel. Keyboard controls: next, reveal, extend time, end.
- **Host controls** (`/#/live/<id>/host`, for the instructor's laptop or phone): same controls plus who hasn't answered, without showing the projector content twice.
- **Student view**: the current question only (answer UI from step 5), "answer locked in", then their own result and, when revealed, the group's results.

### Answers, scoring, leaderboard

- Students write `responses/{questionId}_{uid}`; rules accept them only while the question is open and set `answeredAt` to the server time.
- The host's browser loads the key file, aggregates responses when the question closes, computes points and writes `results/{questionId}` (counts, word-cloud terms, leaderboard top 10) and `scores/{uid}` (that student's points per question and total, readable only by that student and the host; Firestore can't hide single fields, so per-student data needs its own documents).
- Speed points (Kahoot-style): correct answer = `round(1000 × (1 − 0.5 × elapsed / timeLimit))`; without speed points, 1000 per correct answer. Partial scoring per step 5 scales the points.
- Word clouds: entries normalised (case, trim, simple plural folding), counted, profanity-filter list for the projector.

### Reactions and Q&A

- Reactions: a few emoji buttons, throttled to one per 3 seconds per student, shown floating on the presenter view (written as small documents, removed with the session, or batched counters per 5 s to save writes).
- Q&A: anonymous questions (author uid stored only for moderation), upvotes, host can mark answered or hide.

### After the session

- Session archived with all results; each participant gets an `attempts` entry (mode `live`) so it appears in their history with their answers and the group's results. Instructor results view as for timed quizzes, plus CSV export.

## Quota check

A 30-student, 15-question session: ≈ 450 response writes + ≈ 30 host writes + reactions; reads ≈ 30 listeners × ~50 session/result updates = 1,500 plus the host's 450. Well inside the daily limits; reactions are the part to watch (batched counters if needed).

## Acceptance

- Three browsers (host + two students) run a full session in e2e against the emulator, with correct totals and leaderboard.
- Answers after time-out are rejected by the rules.
- A student can open the finished session from their history and see their answers and the group's results.
