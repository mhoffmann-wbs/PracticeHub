# Step 38 — Multi-language quizzes: players choose their language

Goal: when a quiz has translations (`translationOf`), every player picks the language they play in, in self-paced, timed and live quizzes, while scores, results and history stay those of one quiz.

## Scope

- **Self-paced**: a language switch on the quiz page (the flags `LanguageFlags` already shows), defaulting to the UI language when that version exists. Switching before starting opens that version; during an attempt, switching keeps the answers given so far (same question ids).
- **Timed**: a share of a quiz with translations covers all its language versions. Each student picks a language before starting; the submission records which. Results and re-scoring work across versions.
- **Live**: the host starts one quiz (any version); each participant sees the questions in their chosen language (default: UI language, else the host's version). The host's screen shows the host's version; results per question are merged across languages; leaderboard, teams and game modes are unchanged.
- **Sharing**: sharing an item with a batch shares all its language versions (one share, from the idea list).

## As built

The design changed while building it: instead of matching options by position at runtime, the **build gives every translation its original's option ids** (`withOriginalIds`, `src/content/quiz/translation.ts`), so all language versions share question and option ids and any of them can be played for the same timed quiz or live session without mapping answers. Rank items are sorted by id in the built JSON, which made runtime matching by position impossible anyway.

- **Check**: `translationMismatches` (same file) runs in the quiz build for every translation whose original is in the same build (`content:check`, CI): missing or extra questions, other types or points, other option or item counts, other correct options by position, other scoring, scale range, number answer or word-cloud max are errors. The editor's single-file check doesn't have the original, so CI catches mismatches in pull requests. All existing translations passed.
- **Scoring**: `groupKeyLoader` (`src/sections/quizzes/sources.ts`) loads the key of the version played plus the others' and lets text questions accept every version's answers (`withOtherAccepts`). Used by the live host (`HostFrame`), live and timed results, attempt pages and timed quizzes.
- **Self-paced**: unchanged; each version has its own page, progress and history, linked by `TranslationLinks` ("Also in German").
- **Timed**: `primaryAssignment` takes several keys; the quiz page looks up the timed assignment of any version of the item, plays the page's version and saves the attempt (and progress) under the assignment's key (`TimedQuiz` gets `loadKey` and uses `assignment.contentKey`). Leaving and continuing in the other language keeps the answers (same ids).
- **Live**: the student page shows `QuizLanguagePicker` (`src/sections/quizzes/QuizLanguage.tsx`) when the quiz has several versions, starting in the UI language; switching loads that version's item, mid-question too. Not in bingo: the cards hold the host's option texts.
- **Sharing**: `visibleEntries`/`findEntry` (`src/catalog/access.ts`) treat a share of any version as a share of the group; list cards, "Shared with you" and Today find the assignment through every version and open the version in the UI language; the instructors' sharing panel lists the shares of all versions, with a flag on those made through another.
- No Firestore or rules changes. Covered by `src/content/quiz/translation.test.ts`, `tests/e2e/live.spec.ts` (German and English players in one session) and `tests/e2e/assignments.spec.ts` (a timed quiz shared in English, taken in German), with the fixture `tests/fixtures/content/quizzes/sql-checkpoint-de.md`.

## Design (as planned)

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
