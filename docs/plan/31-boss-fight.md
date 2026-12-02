# Step 31 — Boss fight

Goal: the whole class plays together against a monster, without ranking anyone against classmates.

Decided with the instructor: original monsters themed on the quiz's topic; the boss heals after bad rounds, the class shares hearts, fast right answers hit harder, and hit points are tuned automatically.

## Scope

- Mode "Boss fight" (no teams). Questions in quiz order.
- **Monsters**: a small set of original monsters drawn as SVG and animated with CSS (idle, hit, heal, defeated), each with a name and a look per topic family (e.g. a tangled "Overfitting Hydra" for machine learning, a "Null Gremlin" for SQL, a "Cost Kraken" for cloud billing); a generic one for other topics. Chosen from the quiz's topics; the host can pick another.
- **Damage**: each right answer deals damage (more for fast answers with speed points on). **Healing**: a round where fewer than half of those who answered are right heals the boss a little. **Hearts**: the class shares 3 hearts (5 for long quizzes); a round below a third right costs one. The class wins when the boss reaches 0 HP, loses when the hearts are gone or the questions run out.
- **Tuning**: the boss's HP is set from the number of participants and questions so that about 70 % right answers win near the end (formula in `src/content/quiz/games/boss.ts`, pure and tested).
- Presenter: the monster with its HP bar, hearts, hits flying in as answers arrive, the round's effect after each question, a victory or defeat scene. Students: the boss, the class's hearts, and their own hits.
- No leaderboard in this mode; students see only their own contribution. Badge examples: "Monster slayer" (win a boss fight).
- State in `game.boss` (monster, HP, max HP, hearts, per question damage and heal).

## As built

- **Logic** (`src/content/quiz/boss.ts`, pure and tested): four original monsters (`hydra` "The Overfitting Hydra" for machine learning and statistics topics, `gremlin` "The Null Gremlin" for SQL, Python and Tableau, `kraken` "The Cost Kraken" for cloud topics, `golem` "The Bug Golem" for everything else; `monsterFor` takes the first topic with a family). A right answer hits for 100, with speed points up to 150 for an instant answer. A round with less than half right heals the boss by up to 10 % of its hit points; less than a third right (silence included) costs one of the class's hearts (3, or 5 for 12+ scorable questions). Hit points (`startBoss`) = players × scorable questions × 70 % × the average hit × 0.9, so a class right 70 % of the time wins at about 90 % of the quiz; set at the first scored question, when the number of players is known. The class wins at 0 hit points and loses when the hearts are gone or the boss stands at the end (`finishBoss`).
- **Session**: `settings.game` `{ mode: 'boss', monster }` (the start dialog proposes the monster from the quiz's topics; the host may pick another); no leaderboard (the option is hidden and off). `game.boss`: monster, hit points, hearts, each question's damage, healing and heart, each student's damage (`dealt`), and the result. A decided fight goes from that question's result straight to the final results.
- **Views** (`boss.tsx`): the monster drawn as SVG in a course colour (tokens, so dark mode follows), animated with CSS: idle bobbing, a shake when hit, a glow when it heals, falling over when defeated, gloating when it wins (no motion with reduced motion); the hit-point bar (a meter), the hearts, the round's effect ("200 damage (2 of 2 right) · it healed 40 · the class lost a heart") and the result. On the projector (during and after each question, and at the end), on the phones with the student's own damage, on the host's controls and the results page.
- **Results**: the attempt's `game` is `{ mode: 'boss', team: 'class', teamPoints: <the student's damage>, won }`; winning gives `XP.win` to everyone; the badge "Monster slayer" (`game`, mode `boss`, won) is in `content/badges.yml`.

Covered by `src/content/quiz/boss.test.ts` (monsters, tuning: a class at 70 % wins at question 9 of 10 and loses at 50 %, healing, hearts, damage per student), `src/sections/live/hostScoring.test.ts` and `tests/e2e/games.spec.ts` (two students defeat the Null Gremlin after two of three questions).

## Acceptance

- A boss fight with 4 students: right answers lower the HP, a bad round heals and costs a heart, the boss is defeated before the end with mostly right answers; with mostly wrong answers the class loses its hearts; the results page shows how it went.
