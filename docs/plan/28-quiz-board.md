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

## As built

- **Logic** (`src/content/quiz/board.ts`, pure and tested): `autoLayout` (columns from each question's first topic, largest topics first, other questions filling short columns; rows sorted by the share of right answers, unknown 0.5; the hardest leftover becomes the final), and the stage machine `setup → pick → (wager) → question → result → (steal) → pick … → finalWager → final → done` with `pick`, `openTile`, `resolveTile`, `afterResult`, `resolveSteal`, `nextTurn`, `skipTurn`, `endBoard`, `resolveFinal` and `undo` (the last score change: a tile is free again, a steal is taken back, the final's bets count for nothing). Bets: on a wager tile 100 up to the team's score or the board's top value, whichever is more; before the final 0 up to the team's score. A steal goes to the next team in order and plays for half the tile with the answers its members already gave. The board shows each tile's result before the next pick (`result`), so `resultsMode` is always "each".
- **State**: `game.board` on the session (layout, stage, `round`, whose turn, the tile in play, bets, the steal, taken tiles, undo). Every stage change increments `round`. The host writes it with `setGame`, a transaction that does nothing if the round moved on meanwhile (a second host window, a double click), optionally opening the tile's question in the same write. Team points live in `game.scores`; team classic's per-question points don't apply (`teamPoints: false`); students' own points, leaderboard and XP are as in any live quiz.
- **Moves** (`liveSessions/{id}/moves/{uid}`): a student's pick, bet or steal claim, one document rewritten per move with the round. The rules accept a pick only from the team whose turn it is, a bet only from the picking team (wager) or any team (final), a steal only from the team that may steal, and only in the current round. The host's browser listens (`useMoves`), takes the first pick, each team's latest bet (clamped) and a steal claim (`applyMoves` in `boardHost.ts`), and moves the board on; a claimed steal is settled at once, an unclaimed one after 10 s.
- **Setup** (host controls, in the lobby): columns and rows, "Fill the board" (rates from up to 300 earlier attempts at the quiz, `loadQuestionRates`), then drag and drop or tap two places to swap (tiles and the list of unused questions), column names, up to 2 wager tiles, the final question. Saved on the session as `stage: 'setup'` while students join. Not built: saving the layout into the quiz file (the plan's optional extra).
- **Views**: `BoardGrid` (a table: topic headers, point buttons, taken tiles in the team's colour with ✓/✗, points and steals); the projector shows whose turn it is, a found wager tile and its bet, the steal countdown, the final's bets (placed or not, amounts hidden until the end), and above each tile's question its column and value; students tap tiles on their team's turn, bet in a number field limited to what they may bet, and claim a steal; the result ("Pandas wins 200 points") shows on the projector and the phones; the host can pick for the team, skip a turn, undo the last points and end the board early.

Covered by `src/content/quiz/board.test.ts`, `src/sections/live/boardHost.test.ts`, `tests/rules/live.rules.test.ts` (moves) and `tests/e2e/games.spec.ts` (a 2×2 board from the fixture quiz `board-practice`: automatic filling, tap-to-swap, a wager tile; two teams play a right pick, a wrong pick with a steal, the wager tile at its limit, the last tile and the final with bets; scores 800 to −100, the winner told).

## Acceptance

- A host sets up a 3×3 board from a 12-question quiz (auto-fill, then two drags and one wager tile), plays it with 2 teams of 2: a pick, a right and a wrong answer with a steal, the wager tile and the final question; scores match the rules above; the results page shows the final board.
