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

## Acceptance

- In a live quiz with bets, a student who bets 3 and is right gets 3×, one who bets 3 and is wrong loses 2×, one who bets 1 and is wrong loses nothing; the presenter shows the split; the attempt and CSV show bets and calibration.
