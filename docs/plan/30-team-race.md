# Step 30 — Team race

Goal: a fast team game for the projector: teams move forward by how many of their members answer right.

Decided with the instructor: the host picks the picture: a race track (2–4 teams) or tug of war (exactly 2 teams).

## Scope

- Mode "Race" with teams (step 27). Questions run in quiz order as in a classic live quiz.
- After each question every team moves by the share of its members who answered right (so uneven teams are fair), plus a small boost for the team's fastest right answers when speed points are on. The race length is set so a team answering everything right finishes at the last question; the leader at the end wins if nobody finished.
- **Race track**: lanes with original vehicles or runners in team colours, the finish line, positions after each question.
- **Tug of war**: the rope moves by the difference between the two teams' shares; a team wins when the knot reaches its side, or by position at the end.
- Students see their team's position and the share they contributed ("3 of 4 right").
- State in `game.race` (positions per team, per question gains). Pure rules in `src/content/quiz/games/race.ts`.

## As built

- **Logic** (`src/content/quiz/race.ts`, pure and tested): `teamGain` = the share of a team's members who were right + (with speed points) up to 0.2 × that share for how fast the right answers came; `raceStep` adds the gains and finds a winner: on a **track** the first team at or over the line (the number of scorable questions in the session, so a team right on everything arrives at the last one; with the speed boost it may arrive earlier), in a **tug of war** the side the knot (the difference between the two teams' totals) has moved a third of the scorable questions towards (at least 2). `raceScores` gives team points (distance × 100, the winner first) for ranks, history, XP and badges.
- **Session**: `settings.game` `{ mode: 'race', look: 'track' | 'tug' }` (the start dialog asks for the picture; the rules allow these two). The race state (`game.race`: look, length, positions, gains per question, winner) is computed by the host's browser when it leaves a question (`gameAfterQuestion`). Results show after each question; a race won early goes from that result straight to the final results.
- **Teams**: as in step 27; a tug of war only offers 2 teams.
- **Views** (`race.tsx`): lanes with a vehicle per team moving towards a flag, or a rope with a knot between the two teams; both animate and are described in words ("2.4 of 6", "The knot is 1 towards Pandas (2 wins)"). On the projector after each question and at the end, on students' phones (their team marked), on the host's controls and the results page.

Covered by `src/content/quiz/race.test.ts`, `src/sections/live/hostScoring.test.ts`, `tests/rules/live.rules.test.ts` and `tests/e2e/games.spec.ts` (a tug of war won after two of three questions, skipping the third).

## Acceptance

- A race with 3 uneven teams moves each team by its share; tug of war with 2 teams ends early when one side wins; the results page shows the final positions.
