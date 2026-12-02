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

## Acceptance

- A boss fight with 4 students: right answers lower the HP, a bad round heals and costs a heart, the boss is defeated before the end with mostly right answers; with mostly wrong answers the class loses its hearts; the results page shows how it went.
