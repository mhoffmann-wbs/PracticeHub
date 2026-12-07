# Step 38 — Multi-language quizzes: players choose their language

Goal: when a quiz has translations (`translationOf`), every player picks the language they play in, in self-paced, timed and live quizzes, while scores, results and history stay those of one quiz.

## Scope

- **Self-paced**: a language switch on the quiz page (the flags `LanguageFlags` already shows), defaulting to the UI language when that version exists. Switching before starting opens that version; during an attempt, switching keeps the answers given so far (same question ids).
- **Timed**: a share of a quiz with translations covers all its language versions. Each student picks a language before starting; the submission records which. Results and re-scoring work across versions.
- **Live**: the host starts one quiz (any version); each participant sees the questions in their chosen language (default: UI language, else the host's version). The host's screen shows the host's version; results per question are merged across languages; leaderboard, teams and game modes are unchanged.
- **Sharing**: sharing an item with a batch shares all its language versions (one share, from the idea list).

## Design

- **Matching**: versions are matched by question id (already required: "keep the question ids of the original"). Options are matched by **position** within a question unless a translation gives explicit ids (`text {#o-…}`) matching the original's; scoring maps every answer to the original's option ids before checking (`.key.json` of the original). Word clouds and open text are merged as they are (no translation).
- **Checks** (`content:check`): a translation must have the same question ids, types and option counts as its original (error), and the same correct options by position (error), so scores mean the same in every language. Existing translations are fixed where they differ.
- **Live**: `session.contentKey` stays the original; a participant document carries `lang`; students load their version's item JSON; responses are written in original option ids, so `hostScoring` needs no change beyond mapping.
- **History**: attempts store the original's key plus `lang`, so history and the dashboard count one item.
- Guide pages for quizzes (students and instructors) in both languages; `content/README.md` on matching rules.

## Open points

- Whether a quiz without translations should hide the switch entirely (likely yes).
- Option order with `shuffleOptions`: shuffle the original's ids and map, so every language shows the same order to the same player.

## Acceptance

- A student with the UI in German opens a quiz that has a German translation and plays it in German; switching to English mid-attempt keeps the answers.
- In a live session started with the English version, a participant picking German answers in German; the host's per-question results count both.
- `content:check` fails for a translation with a missing question or a different number of options.
