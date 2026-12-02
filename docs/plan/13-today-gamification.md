# Step 13 — Today page, streaks, XP and badges

Goal: a home page that tells each student what to practise now, and light gamification that rewards regular practice.

## Today page (Home)

- **Live now** banner (from step 8) at the top.
- **Due**: open timed quizzes and assignments with due dates, nearest first.
- **Flashcards due today** per pack with a "Study all due" button (mixed queue across packs).
- **Continue**: items in progress (unfinished quiz attempts, warmups with open tasks, material half read).
- **New for you**: items added or shared since the last visit, filtered to the student's batch courses.
- **Suggested practice**: content for the student's weakest topics (from step 12's aggregation, computed client-side for themselves).
- Each section contributes cards through the registry's `todayItems` hook, so future sections appear here without changing the page.

## Streaks, XP, badges

- **Streak**: consecutive days with at least one practice action (answering a question, rating a card, running a task); one "freeze" per week; shown on Today and the profile.
- **XP**: per answered question (more if correct), per card review, per solved warmup task, per completed item; capped per item per day so repeating easy things doesn't farm XP.
- **Badges**: first quiz, first live quiz, streaks (3/7/30 days), pack learned, series completed (e.g. all SQL warmups of a short course), topic mastery (≥ 80 % correct over ≥ 20 questions in a topic). Defined in `content/badges.yml` (id, EN/DE name and description, icon, rule from a small fixed set of rule types), so new badges need no code.
- Stored in `summaries/{uid}`; computed in the student's browser, so not cheat-proof (stated on the page). Students can turn gamification display off.
- Instructor overview shows streaks and last activity but not XP rankings, to keep it about learning.

## As built

- **Contributions**: `Section.today` lazily loads a `TodayPart` whose `useItems(ctx)` hook returns items (title, link, note, group, rank); the page shows the groups in a fixed order, an item only in the first group that lists it. Home contributes Due, New for you and Suggested; quizzes, warmups and material Continue; flashcards the cards due today.
- **Live now** stays the section banner above every page (step 8), so it's on Today without extra code.
- **New for you** needs no dates in the catalog: the browser remembers when the student first saw each entry and assignment on Today (`ph.today.firstSeen.<uid>`); entries seen in the last 7 days count as new. On the first visit the catalog counts as seen; shares are new all the same.
- **Flashcards due**: the summary entry of a pack now carries `nextDueAt`, so Today reads the details only of packs with cards due by tonight (packs studied before this step are read once until their next review). "Study all due" (`/flashcards/due`) studies the due cards of every pack in one queue (no new cards), merged by due time.
- **Suggested practice** uses the student's own answers per topic (`game.topics`, counted at each quiz submission) rather than step 12's batch aggregation: topics with at least 5 answers and under 70 % correct, weakest first, two items each.
- **Streak**: local days with a practice action (answering a question, rating a card, running a warmup check, finishing an item); one freeze per Monday–Sunday week bridges a single missed day. Today counts as open until midnight.
- **XP**: 2 per answer (+3 when right), 1 per card rating, 10 per solved warmup task, 20 per completed item, 2 per live answer; at most 150 per item and day. Own quizzes and packs (kept in the browser) don't earn XP or streak days.
- **Badges** in `content/badges.yml` with six rule types (completed, live, streak, series, topic, xp), validated by `content:check` and shipped in the catalog. The page that shows them stores newly earned ones with the time; they stay earned.
- **Hiding**: a per-device setting on the profile (`ph.gamification`); practice still counts while hidden. Instructors don't see the stats on their own Today page.
- **Instructors** see each student's current streak in the overview (and its CSV) and on the student page with the best streak; XP is never shown to them.

## Acceptance

- Today shows the right items for a seeded student (unit tests for each contributor): `src/sections/home/today.test.ts` (due, new, suggested), `src/catalog/today.test.ts` (continue for quizzes, warmups, material), `src/sections/flashcards/today.test.ts` (cards due), on the fixture in `src/test/today.ts`.
- Streak and XP rules covered by unit tests with fake dates (time zones: the student's local day): `src/data/gameModel.test.ts`, including Berlin vs New York and a daylight-saving change.
