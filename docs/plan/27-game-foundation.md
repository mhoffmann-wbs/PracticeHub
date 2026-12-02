# Step 27 — Game modes: foundation and teams

Goal: live sessions can be played as games. This step builds what every game mode shares: choosing a mode, teams with their own chat and voice, team answers, a game state the host drives, and results that count like a live quiz. It ships with one mode that uses all of it: **team classic**, an ordinary live quiz played in teams.

Decided with the instructor (December 2026): classes are mostly remote (everyone on their own device, the presenter view screen-shared in a call) with up to ~15 students; teams are shuffled at random and the host can adjust them; a team's answer is the majority of its members; teams get their own chat and voice; games count for progress, the dashboard, XP and badges, and get a results page; the presenter view has animations and optional sounds.

## Scope

### Starting a game

- The "Start live session" dialog gets a **mode**: Classic (today's live quiz), and the game modes as they are built (team classic here; quiz board in step 28, race in 30, boss fight in 31, bingo in 32). Each mode declares whether it uses teams, which question types it can use (games need scorable questions: single, multiple, numeric, ranking, open text with accepted answers; info slides only where the mode says so) and its own setup screen.
- Mode and its options are stored in the session (`settings.game`), fixed at the start.

### Teams

- In the lobby the host sets the number of teams (2–4) and shuffles the students who have joined into balanced teams; latecomers go to the smallest team. The host can drag people between teams until the first question opens (and move latecomers later). Team names and colours come from a fixed list of original names (e.g. "Pandas", "Lambdas", "Kernels", "Tensors"); the host can rename.
- Teams live in the session document (`teams`: id, name, colour; `teamOf`: uid → team id), written only by the host. Students see their team in the lobby and on every screen.

### Team chat and voice

- Each team has its own peer-to-peer room (a second `LiveRoom`), found and encrypted with a per-team secret that only the team's members can read (`liveSessions/{id}/teams/{teamId}`: secret and member uids, rules: members and instructors read, host writes). The host can join any team's room to listen in.
- The panel gets a room switch: **Class** (the instructor, the shared screen, everyone) and **Team**. Chat shows both, labelled; voice is in one room at a time ("Talk to: Class | Team"), so nobody is heard in two places. When a question opens in a team game, students' voice moves to the team room by default; the host can call everyone back to the class room.

### Team answers

- Every student answers as in a normal live quiz (their own response, their own practice and progress).
- A team's answer is the most common answer among its members who answered (identical option sets for multiple select; normalised text or number for typed answers); a tie, or nobody answering, is wrong. Students see their team's current majority while the question is open ("2 of 3 chose B"), from a small `teamVotes/{teamId}` document the host updates as responses arrive (counts only, no names), so teams can converge.
- Scoring happens in the host's browser as today (`hostScoring.ts`), extended with team scoring in `src/content/quiz/teams.ts` (pure, tested): per question each team's majority, correct or not, and the points the mode gives.

### Game state

- `liveSessions/{id}.game` holds what the projector and phones show beyond the current question: team scores and the mode's own state (step 28 adds the board, step 31 the boss). Host writes only; the rules check its size, not its meaning (the host's browser is trusted, as for scores).
- `nextAction` becomes per mode: each mode has a small state machine in `src/content/quiz/games/<mode>.ts` (pure: given session, game state and results, the next host action and the new game state), so modes are testable without Firebase.

### Results, XP, badges, history

- Each participant's `attempts` entry is written as for a live quiz, plus `game` (mode, team, team rank, team points). Progress and the dashboard work unchanged.
- XP as for live quizzes; a win adds a bonus. New badge rule type `game` (`mode` optional, `result`: `played` or `won`) in `content/badges.yml`; `summaries/{uid}.game.games` keeps per mode how many were played and won.
- The session's results page shows the game: final team scores and the mode's final state (board, boss, track), and stays revisitable from history.

### Presenter view and sounds

- A shared scene frame for game modes (team scores bar, round banner, animations that respect reduced motion).
- Short original sound effects (correct, wrong, round start, win), synthesised with Web Audio (no audio files), off by default; the host toggles them on the presenter view, so they reach students through the screen share.

## Out of scope

- Teams in classic live quizzes without a game (they come with team classic here).
- Students choosing teams themselves, or skill-balanced teams.

## As built

- **Modes** (`src/content/quiz/games.ts`): `GAME_MODES` (`classic`, `teams` so far) with whether a mode uses teams, and `applyQuestion`, which turns a question's responses into the next `GameState` (team scores and each team's round per question). The start dialog's "How to play" sets `settings.game.mode` (missing = classic, as in older sessions); the rules list the allowed modes. Team classic plays every question in quiz order; polls and info slides give no team points.
- **Teams** (`src/content/quiz/teams.ts`, pure and tested): `defaultTeams` (Pandas, Lambdas, Kernels, Tensors; colours as tokens `--team-blue|orange|green|purple`, aliases of the course colours so dark mode follows), `shuffleTeams`, `placeLatecomers` (smallest team first), `voteKey` (option sets in any order, typed text folded, numbers as they are), `majority` (a tie is no majority), `scoreTeams` (1000 points for a right majority; ties and silence are wrong), `teamRanks`. The session holds `teams` and `teamOf`; `setTeams` writes them together with one `teams/{teamId}` document per team (room secret and member uids; the secret stays when the team is changed).
- **Host**: the controls page's Teams card makes 2–4 teams from everyone who joined, shuffles again, renames, and moves people with a select per person (instead of drag and drop: works by keyboard and on phones), also during the game. `HostFrame` shuffles everyone into two teams if a team game starts without teams, places latecomers, writes `teamVotes/{teamId}` (counts only) whenever the open question's responses change, and writes the new `game` with the results when it leaves a question. Live attempts get `game` (mode, team, team name, team rank and points, won).
- **Students** see their team under the title, while a question is open how their team votes ("1 of 2 answered · most chose: WHERE"), after the reveal whether their team got it, and at the end their team's place. Finishing a team game records it in `summaries/{uid}.game.games` (session → mode, won) and gives `XP.win` (50) to the winning team; the badge rule type `game` (`mode`, `result` played/won, `count`) counts them, with "Team player" and "Winning team" in `content/badges.yml`.
- **Presenter**: the teams in the lobby, a team score bar during the game, each team's answer (right, wrong, tied) above the chart, and the team ranking at the end ("Pandas wins!", or "It's a tie: …"). Short sounds synthesised with Web Audio (`sounds.ts`: question opens, results, final) play when the host switches "Sounds" on (per browser, `ph.liveSounds`); with the presenter view shared in the call, students hear them.
- **Team rooms**: `useTeamRoom` opens a second `LiveRoom` with id `<sessionId>-team-<teamId>` and the team's secret. The panel adds a team chat tab (with how many teammates are connected) and "Talk to: Class | Team": voice goes to one room at a time (`Media.setLocal` on one, null on the other). Students' voice moves to the team while a question is open or closed and back to the class otherwise; they can switch by hand in between. The host can join one team's room at a time ("Join a team's room"). Hands, screen sharing and "Mute everyone" stay in the class room. Chats are separate tabs rather than one labelled list (clearer which room a message goes to).
- **Results**: the results page shows the team ranking and a team column (table and CSV); the attempt page says how the student's team did. "Download my data" includes the student's team per session (the session document is the host's, so it isn't deleted with the account; it holds only the uid → team id).
- **Rules**: `settings.game` (fixed with the settings), `teams` (≤ 4), `teamOf` (≤ 300), `game` (scores and rounds) by the host; `teams/{id}` read by its members and instructors; `teamVotes/{id}` read by participants whose `teamOf` entry is that team; `game` on live attempts; `games` in the summary's `game`.

Covered by `src/content/quiz/teams.test.ts`, `src/sections/live/hostScoring.test.ts` (team games), `src/data/gameModel.test.ts` (live games), `tests/rules/live.rules.test.ts` (game modes and teams), `tests/rules/progress.rules.test.ts`, and `tests/e2e/games.spec.ts`: a host and four students in five browsers; the host makes two teams and moves everyone; teammates chat in their room and the other team doesn't see it; voice switches to the team while a question is open; majorities, a tie and scores over three questions; the winner and the runner-up are told; the "Team player" badge; history and the results page show the teams.

## Acceptance

- A host starts a team classic game with 3 teams for 6 students, adjusts the teams, and runs 3 questions. Teammates chat and talk in their team room without the other teams hearing them; the team majority is shown while a question is open; team scores are right after each question (majority, ties wrong); at the end every student's history has the game with their team and rank, and the "first game" badge is earned.
- Students can't read other teams' secrets, and only the host writes teams, votes and game state (rules tests).
