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

## Acceptance

- A race with 3 uneven teams moves each team by its share; tug of war with 2 teams ends early when one side wins; the results page shows the final positions.
