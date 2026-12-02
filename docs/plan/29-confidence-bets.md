# Step 29 — Confidence bets

Goal: students say how sure they are before answering, which trains judging their own knowledge. An option for any live quiz (classic or game modes where it fits).

Decided with the instructor: the bet comes before the options are shown.

## Scope

- Setting "Confidence bets" in the start dialog (live quizzes; also team classic).
- When a question opens, students first see only the question text and bet 1, 2 or 3 ("guessing", "fairly sure", "certain"); then the options appear. No bet within the first third of the time counts as 1.
- Scoring: points × bet when right, minus points × (bet − 1) when wrong (so a 1 never costs anything). With speed points, the speed part applies before the bet.
- The bet is part of the student's response (`responses/.../bet`, 1–3; rules check it and that it's set before the answer: the response is written once, with both).
- Results: the presenter shows the answer distribution split by bet; the student's attempt shows each bet; the results page and CSV add a calibration summary per student (how often they were right at each bet level) and for the class.
- A small calibration card in the student's history ("When you were certain, you were right 9 of 10 times").

## As built

- **Setting**: "Confidence bets" in the start dialog (`settings.bets`), for classic and team games; not for the quiz board, which has its own bets.
- **Student**: for scorable questions, the question opens with its text only and "How sure are you?": Guessing ×1, Fairly sure ×2, Certain ×3; the options follow. A student who hasn't bet after a third of the time sees the options with a bet of 1. Polls, word clouds and scales have no bet. The bet goes with the answer in the same response (`responses/…/bet`, 1–3; the rules accept it only in sessions with bets).
- **Scoring** (`betPoints` in `src/content/quiz/live.ts`): right = points (with speed points already applied) × bet; wrong = −1000 × (bet − 1); a partly right answer keeps its points without the bet. Totals and live points can therefore be negative (the rules no longer require ≥ 0). Team majorities (step 27) are unaffected.
- **Results**: each question's result stores the split by bet (`stats.bets`: bet → answered, right), shown on the projector and in the group results ("Certain: right 1 of 2 times · …"). Live attempts keep `bets` (question → bet); the attempt review shows the bet under each question and the attempt's calibration; the history page has a card "How well you know what you know" across all live quizzes with bets. The instructor's results page has the class's calibration, a per-student column and CSV columns per bet level (`calibration`).

Covered by `src/content/quiz/live.test.ts`, `src/sections/live/hostScoring.test.ts`, `tests/rules/live.rules.test.ts` and `tests/e2e/live.spec.ts` (two students bet Certain on the first question, one right (3,000), one wrong (−2,000), then guess; the split on the projector, the history card and the results page).

## Acceptance

- In a live quiz with bets, a student who bets 3 and is right gets 3×, one who bets 3 and is wrong loses 2×, one who bets 1 and is wrong loses nothing; the presenter shows the split; the attempt and CSV show bets and calibration.
