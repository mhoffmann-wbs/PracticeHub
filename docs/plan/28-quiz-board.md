# Step 28 — Quiz board

Goal: a quiz played on a board of tiles: columns are topics, rows are point values (harder questions are worth more), and teams take turns picking tiles.

Decided with the instructor: teams (step 27); everyone answers every tile, but only the picking team wins or loses its points; stealing, hidden wager tiles, a final wager question and lost points for wrong answers are all in; the board is filled automatically and adjusted by drag and drop.

## Scope

### Setup (before the lobby opens)

- From any quiz with live mode: choose the number of columns (2–6) and rows (2–5). The app proposes columns from the questions' topics (a question's own topics, or the quiz's; the largest topics first) and rows by difficulty: questions sorted by how often they were answered correctly in earlier attempts and live sessions (the dashboard's per-question stats; questions without history in the middle). Point values 100, 200, … per row.
- The host drags questions between tiles and from a list of unused questions, renames columns, and marks 1–2 tiles as **wager tiles** (hidden on the board). One more question can be set aside as the **final question**.
- The layout is saved with the session (`game.board`: columns with names and tile question ids, wager tiles, final question). Optional: "Save layout in the quiz" writes it to the quiz file through the editor (a `board:` block in the front matter), so the next game starts from it.

### Play

- Teams take turns in a fixed order. The picking team's captain (any member; the first tap counts) picks a free tile on their phone; the host can pick for them.
- The question opens for everyone. Everyone answers individually as in step 27; the picking team's majority decides: right wins the tile's points, wrong loses them.
- **Steal**: after a wrong (or tied) answer, the next team in order may claim the steal within 10 s (one tap by any member); their majority on the same question (already given) wins or loses half the points. Only one steal per tile.
- **Wager tile**: the picking team bets up to its score (at least 100, at most the board's highest tile value if its score is lower) before the question shows; a right answer wins the bet, a wrong one loses it. Shown with an animation on the projector.
- **Final question**: every team bets up to its score (0 if it has none) before the question shows; then all teams answer; bets are won or lost by the majority.
- Points for students' own XP and the leaderboard come from their own answers as in a live quiz; team points are the game's.

### Views

- Presenter: the board (taken tiles show the team colour), team scores, whose turn, the open question full screen, then the result with the points moving to the team.
- Student: their team and whose turn; the board to pick from when it's their team's turn; the question; steal and wager buttons when they apply.
- Host controls: pick for a team, skip a turn, undo the last score change, end the board early (then the final question).

## Data

- `game.board` (layout) and `game.state`: taken tiles (team, right/wrong, steal), scores, turn, the current tile, bets. Host writes. Students' picks, steal claims and bets go to `liveSessions/{id}/moves/{uid}` (one small document per student, rewritten; the rules accept only the current turn's kind and the student's own team), which the host reads and applies.

## Acceptance

- A host sets up a 3×3 board from a 12-question quiz (auto-fill, then two drags and one wager tile), plays it with 2 teams of 2: a pick, a right and a wrong answer with a steal, the wager tile and the final question; scores match the rules above; the results page shows the final board.
