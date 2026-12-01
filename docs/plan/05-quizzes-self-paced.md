# Step 5 — Quizzes, self-paced

Goal: Mentimeter-style quizzes students can take any time, one full page per question, with every question type, scoring, a history they can revisit, the Mentimeter importer, and quizzes students build for themselves.

## As built

- Quiz module `src/content/quiz/` (Node-safe, unit-tested): `parse.ts` (Markdown → quiz with line-numbered issues; `{ draft: true }` lets the editor open quizzes without courses yet), `serialize.ts` (quiz → Markdown; round-trips), `split.ts` (quiz → item without answers + key), `scoring.ts`, `ids.ts`. The format is documented for authors in `content/README.md` (a test parses its example).
- No answer hashing: the item JSON has no answers and the key file is loaded only to check (see [architecture.md](../architecture.md#answers)).
- Option ids are a hash of the option text (reordering keeps them, editing the text changes them); question ids are random `q-xxxx`, added by `npm run content:ids` or the editor.
- `.poll` = `.single` without a correct option; a `.multi` without correct options is a multi-choice poll. `.rank` with a numbered list has a right order, with a bulleted list it is an opinion ranking.
- Player (`src/sections/quizzes/player/`): start page with the feedback choice (check each question / at the end), one page per question (keys 1–9, Enter, arrows; "Skip" when unanswered), pause and continue after a reload (`ph.attempt.<key>`), result with review and "retry wrong questions". Repo quiz attempts go to `attempts/` and count as progress (answered share up to 99 %, done on submit, score of full attempts, per-question correctness in `details`).
- History tab with every attempt and a review page per attempt; own quizzes keep results in the browser.
- Own quizzes in `localStorage` (`ph.myQuizzes`, `ph.myQuizResults`) rather than IndexedDB: they are small text. Editor with a form and a Markdown view (`src/sections/quizzes/editor/`), share links (lz-string, warning above 6,000 characters), `.md` download.
- Mentimeter importer: rules in `src/content/importers/mentimeter.ts`, workbook reading in `xlsx.ts` (SheetJS 0.20.3 from the SheetJS CDN; it recomputes each sheet's range because Mentimeter declares `A1:A396` while using columns A–C). Also a CLI: `npm run import:mentimeter`. The seed quiz `content/quizzes/uml-clustering.md` came from the fixture (hint texts stripped, empty slide replaced by an intro).
- Found while testing: a smooth `scrollIntoView` returns a promise in current Chromium, which an expression-bodied effect handed to React as its cleanup (crash in production builds only); an ESLint rule now requires block bodies (or `void`) in effects. And a race at sign-up between writing the profile and the session's "repair missing profile" logic, now suppressed during sign-up.

## Quiz file format

`content/quizzes/<id>.md`. Common front matter plus:

```yaml
modes: [self, timed, live]   # which modes the quiz may be used in (default: all)
shuffleOptions: true          # default true; ranking items are always shuffled
timePerQuestion: 30           # seconds, default for live mode; per question override with time=
passPercent: 70               # optional, shown on the result page
```

Each question is a `##` heading: the heading text is the question, the attribute suffix holds its id, type and options. Everything until the next `##` belongs to it.

```markdown
## Instructions {#s-01 .info}
Answer on your own first; we discuss after each question.

## Which of the following can be done with unsupervised machine learning? {#q-3f9a .multi}
- [x] Clustering data into groups
- [x] Compressing/remapping a high dimensional dataset into fewer dimensions while preserving structure
- [x] Identifying anomalies in the dataset
- [ ] Training a machine to make predictions based on patterns in labeled data

> Supervised learning needs labels; the other three find structure without them.

## What kind of algorithm is KMeans? {#q-71c0 .single points=1 time=20}
- [ ] Anomaly detection
- [ ] Dimensionality reduction
- [x] Clustering
- [ ] Classification

## One word: what comes to mind for "feature scaling"? {#q-wc01 .wordcloud max=3}

## How confident are you with KMeans? {#q-sc01 .scale min=1 max=5 low="Not at all" high="Very"}

## Order the KMeans steps {#q-rk01 .rank}
1. Choose k
2. Initialise centroids
3. Assign points to the nearest centroid
4. Move centroids to the mean of their points

## Name the metric that measures within-cluster sum of squares {#q-tx01 .text}
accept: inertia | WCSS | within-cluster sum of squares

## How many clusters does the elbow plot suggest? {#q-nm01 .number}
answer: 4 ± 0
```

- Types: `.info` (no answer), `.single`, `.multi`, `.wordcloud`, `.scale`, `.rank`, `.text`, `.number`. `.poll` is `.single`/`.multi` without any `[x]` (no scoring, results only).
- Option ids are derived from the option's position plus a short hash of its text, stored in the build output; reordering options keeps ids, editing text changes them (the validator warns when a published quiz's option ids change).
- A blockquote after the options is the explanation, shown after answering.
- Question-level `topics=` overrides the quiz topics for weak-topic statistics.
- Images: `![alt](images/foo.png)` relative to `content/quizzes/`, copied by the build.
- Code in questions and options: inline code and fenced blocks are allowed.

## Scoring

- `single`, `text`: 1 point (or `points=`) if correct.
- `multi`: all-or-nothing by default; `scoring=partial` gives (correct ticks − wrong ticks) / correct options, floored at 0.
- `rank`: full points for the exact order; `scoring=partial` gives points per item in the right position.
- `number`: correct inside the tolerance.
- `info`, `wordcloud`, `scale`, `poll`: no points; count as answered.

## Player

- Start page: title, description, tags, number of questions, estimated time, previous attempts with scores, Start / Continue.
- One full-screen page per question (large type, works on phones and projectors), progress bar, back/next, keyboard shortcuts (1–9 to pick, Enter to confirm). Self-paced feedback setting chosen by the student: "check each question" (shows correct/incorrect and the explanation right away, using the hash) or "check at the end".
- Ranking by drag and drop with a keyboard alternative (move up/down buttons). Word cloud input accepts up to `max` short entries. Scale shows a slider with labels.
- Result page: score, per-question review (your answer, correct answer, explanation from the key file), "retry wrong questions", "retry all".
- Attempts are saved to `attempts/` (mode `self`) on submission; unfinished attempts are kept locally (`ph.attempt.<quizId>`) and resumable.

## History ("revisit")

- "My quizzes" lists every attempt (self, timed, live from steps 7–8) by date with score; opening one shows the full review. For live sessions it also shows the group's results per question (from the session's `results/` documents).

## Mentimeter importer

Source format (an exported results workbook, fixture `tests/fixtures/quizzes/mentimeter-uml.xlsx`):

- Sheet "Voters": one row per voter and session with all answers as columns; ignored except to count sessions.
- One sheet per session ("Session 1", "Session 2", ...). Each slide is a block: a header cell `Question N` or `Slide N`, then rows `Date (UTC)`, `Session`, `Type` (`choices`, `slide`; others such as `wordcloud`, `open`, `scales`, `ranking`, `qfa` may appear in other exports), `Question` or `Title`, `Respondents`, a blank row, then for `choices` a header row `Choices | Votes | Correct answer` followed by one row per option with `True`/`False`. Blocks are separated by blank rows. Slide blocks carry no content beyond the title ("No votes for this session").
- Import rules: take the session sheet with the most question blocks; `choices` with more than one `True`, or text containing "choose all that apply", becomes `.multi`, exactly one `True` becomes `.single`, none becomes a poll; trailing "(choose one)"/"(choose all that apply)" hints are kept but can be stripped by a checkbox; option text is trimmed (the export has leading spaces and non-breaking spaces); `slide` blocks become `.info` with the title (empty titles are dropped); other types map to their closest type with a warning; votes are discarded.
- Parsing in the browser and in Node with SheetJS (installed from the SheetJS CDN tarball, since the npm `xlsx` package is outdated) in `src/content/importers/mentimeter.ts`.
- UI: drop a file → preview of the converted quiz in the editor (title, tags to fill in) → save as my quiz (browser), download as `.md`, or for instructors open a PR (step 6).

## Student-made quizzes

- "My quizzes → New quiz" opens the quiz editor (form-based: add question, pick type, options with correct ticks, explanation; plus a Markdown source tab). The same editor is reused by instructors in step 6.
- Stored in IndexedDB (`ph.myQuizzes`), playable like repo quizzes, with local-only progress.
- Share: as a link `#/quiz/shared/<data>` where `<data>` is the quiz compressed with lz-string (the app warns above ~6 KB of compressed data and offers the file instead), or as a downloaded `.md` file. Opening a shared link or importing a file shows a preview and "Save to my quizzes". Shared quizzes include the answers (they are the author's own).

## Seed content

- `content/quizzes/uml-kmeans.md` converted from the Mentimeter fixture with the importer (courses `data-science`, topics `uml`, `kmeans`, `scaling`).

## Acceptance

- All eight question types render, accept answers and score as specified (unit tests per type, e2e for one full quiz).
- The Mentimeter fixture imports into a valid quiz that matches the seed file.
- The built quiz JSON contains no plain correct answers (test).
- A student can build a quiz, share it as a link, and another browser can open and play it.
