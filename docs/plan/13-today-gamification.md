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

## Acceptance

- Today shows the right items for a seeded student (unit tests for each contributor).
- Streak and XP rules covered by unit tests with fake dates (time zones: the student's local day).
