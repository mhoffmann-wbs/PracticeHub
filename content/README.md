# Content

Everything students practise lives here as files. Instructors can also create and edit quizzes, flashcard packs, warmups and material pages in the app (Publishing); that opens a pull request with the same files. The app builds them into its catalog; `npm run content:check` validates them (CI runs it on every pull request), and `npm run content:ids` fills in missing ids.

- `site.yml`: site title and default content language.
- `courses.yml`: course tags. A new course also needs a colour token `--course-<id>` in `src/ui/tokens.css`.
- `topics.yml`: topic tags, each belonging to one or more courses. Content may only use listed tags; add new ones together with the content that needs them.
- `sets.yml`: sets, named groups of items that lists can be filtered by (e.g. one course's practice quizzes). Quizzes and warmups can join one. Optional.
- `badges.yml`: badges students can earn (see [Badges](#badges)).
- `deleted.yml`: items deleted from the library (see [Deleting content](#deleting-content)). Optional.
- `instructors.yml`: the instructor allowlist as GitHub accounts (login, numeric id, name). Add one with `npm run instructors:add -- <github login>`, which also regenerates `firestore.rules`; commit both. Instructors link that GitHub account in their profile to be recognised.
- `materials/<id>.md`: learning material pages.
- `quizzes/<id>.md`: quizzes.
- `flashcards/<id>/`: flashcard packs, one folder each.
- `warmups/<id>.md`: SQL and Python warmups.
- `datasets/<id>/`: datasets for warmups (`dataset.yml` and a MySQL dump, or data files such as CSV).

Formats of the other content types are added here as they are built (see `docs/plan/`). Quickest way to start a quiz from a Mentimeter export: `npm run import:mentimeter -- export.xlsx content/quizzes/my-quiz.md --title "My quiz" --strip-hints`, then set courses and topics.

## Front matter (all content)

```yaml
---
id: exam-prep-apps          # kebab-case, unique per type, never changed (progress is keyed by it)
title: Exam preparation apps
description: Optional one-liner for lists and search.
courses: [data-science]     # from courses.yml, at least one
topics: [python, sql]       # from topics.yml
lang: en                    # en | de; defaults to site.yml
visibility: public          # public | hidden (hidden items appear only when shared with a batch: "Share with batch…" on the item's page; the app's editors and importers start new quizzes, packs and warmups as hidden)
authors: [mhoffmann-wbs]    # GitHub logins, optional
---
```

## Material pages

Extra front matter: `pinned: true` lists the page first, `order: 10` sorts pages (ascending, then by title).

The body is Markdown (raw HTML is not rendered). `##` and `###` headings make the table of contents. A link that stands alone in a paragraph becomes a link card; a line directly below it is the card's description:

```markdown
[StatLab101](https://mhoffmann-wbs.github.io/StatLab101/)
An interactive statistics lab for building intuition.
```

## Quizzes

Extra front matter: `modes: [self, timed, live]` (where the quiz may be used; default all), `shuffleOptions: false` (keep the option order), `timePerQuestion: 30` (seconds in live mode), `passPercent: 70`, `set: tableau-practice` (a set from `sets.yml`) with `order: 3` (position in the set), and `translationOf: <id>` for a quiz in another language (`lang`) than the quiz it translates. Lists show an original and its translations as one card in the UI language, with a flag per language. A translation points at the original, not at another translation, and there is one per language. Keep the question ids of the original, so the versions can be compared; ids only need to be unique within a file. A translation must match its original question by question: the same question ids, types and points, the same number of options (and ranking items) with the right ones in the same places, and the same answers for numbers and scales (`content:check` reports every difference). The build then gives the translation's options the original's ids, by position, so students can take a shared timed quiz or a live session in either language and the answers count as one quiz; text questions accept the answers of every version. Sharing one version with a batch shares all of them.

Text before the first question is the introduction. Each question is a `##` heading with an attribute block: `{#id .type key=value ...}`. Leave the id out and `npm run content:ids` adds one; never change an id afterwards (answers and progress are stored by it). Everything up to the next `##` belongs to the question:

````markdown
## Instructions {#s-01 .info}
An info slide: no answer, just text.

## What kind of algorithm is KMeans? {#q-71c0 .single points=2 time=20}
- [ ] Classification
- [x] Clustering

> The explanation, shown after answering (a blockquote; several lines are fine).

## Which can unsupervised learning do? {#q-3f9a .multi scoring=partial}
- [x] Clustering
- [x] Finding anomalies
- [ ] Classifying labelled data

## Which language do you prefer? {#q-po01 .poll}
- [ ] Python
- [ ] SQL

## One word for "feature scaling"? {#q-wc01 .wordcloud max=3}

## How confident are you? {#q-sc01 .scale min=1 max=5 low="Not at all" high=Very}

## Order the KMeans steps {#q-rk01 .rank}
1. Choose k
2. Initialise centroids
3. Assign points

## Name the metric {#q-tx01 .text topics=clustering}
```python
model.______
```
accept: inertia | WCSS

## How many clusters? {#q-nm01 .number}
answer: 4 ± 0.5
````

- Types: `.info`, `.single` (one `[x]`), `.multi` (several `[x]`), `.poll` (no `[x]`; a `.multi` without `[x]` is a multi-choice poll), `.wordcloud` (`max=` words), `.scale` (`min=`, `max=`, `low=`, `high=`), `.rank` (numbered list = correct order; bulleted list = opinion ranking without a right answer), `.text` (`accept:` answers separated by `|`; case, spaces and a final full stop are ignored), `.number` (`answer: 42` or `answer: 3.5 ± 0.1`).
- `points=` (default 1), `time=` (seconds in live mode), `topics=a,b` (topic tags of this question, for weak-topic statistics), `scoring=partial` (`.multi`: right ticks minus wrong ticks; `.rank`: items in the right place).
- `.hidden` after the type (`{#q-71c0 .single .hidden}`) hides a question from students: it is left out of what the app downloads for every mode (self-paced, timed, live, games), of question counts and of scores; instructors still see it, tagged, under "All questions and answers" and in the editor. At least one question must stay visible, and a translation hides the same questions as its original. Like everything in the repo, the file itself stays public.
- Text other than options and directives is shown with the question, e.g. a code block. Options may use inline Markdown such as `` `code` ``.
- Answers are stored by option id, which comes from the option's text (case and spacing ignored). An option whose wording was fixed after students answered keeps its old id after the text, `- [x] `eps` (epsilon) {#o-4k2x9a}`, so those answers still count; the quiz editor writes it when you edit an option's text. To replace an option with a different answer, give it a new text without the id: answers to the old option then don't count (the question is left out for them in results).
- Images: put them in `quizzes/images/<quiz id>/` and show one with a relative link, `![What it shows](images/venn.png)`, in the introduction, a question's text, an option, a ranking item, a scale label or an explanation. Same rules as pack images: lowercase names with letters, digits, `.`, `_` and `-`; PNG, JPG, GIF, WebP or SVG, up to 1 MB each. `content:check` reports images a quiz links that don't exist, and warns about images no question uses and folders of no quiz. A translation has its own folder (its own id). The quiz editor adds and removes images too. An image in an explanation is published like any other, so it can be opened before answering.
- The app downloads quizzes without the answers; the answers are in a separate file it loads only to check them. Both are public, like everything in this repository.

## Flashcard packs

A folder `flashcards/<id>/` (the folder name is the pack's id) with `pack.md`, one Markdown file per subtopic and, optionally, an `images/` folder. A card (or the intro) shows an image with a relative link, `![What it shows](images/vpc-subnets.png)`; images elsewhere can still be linked by URL. Image names use lowercase letters, digits, `.`, `_` and `-`; PNG, JPG, GIF, WebP or SVG, up to 1 MB each (smaller is better: students download every pack for offline use). `content:check` reports images a card links that don't exist, and warns about images no card uses. The pack editor adds and removes images too.

`pack.md` has the common front matter plus the subtopics in order, and optionally `newPerDay` (new cards a student starts per day in spaced repetition, default 20). `group` only groups subtopics visually, e.g. by exam domain. Text below the front matter is the pack's introduction.

```yaml
---
id: sql-basics
title: SQL basics
courses: [data-analytics]
topics: [sql]
subtopics:
  - { id: filtering, title: Filtering rows, group: Queries }
  - { id: grouping, title: Grouping, group: Queries }
---
```

`<subtopic id>.md` holds the cards, one per `##` heading with an id (`npm run content:ids` adds missing ones; never change them, review progress is stored by card). The heading is the front and the text below it the back. For a longer front (code, lists), leave the heading empty and put the front above a line `???`:

````markdown
## Which clause filters groups? {#c-hv01}

`HAVING`, after the aggregation.

## {#c-ct01}

What does this count?

```sql
SELECT COUNT(email) FROM users;
```
???
The rows where `email` is not `NULL`.
````

Both sides are Markdown; use `###` or smaller for headings inside a card. A subtopic file may start with front matter `topics: [...]` to tag its cards differently from the pack. Card ids are unique within the pack.

Packs can also be imported in the app (Flashcards → Import), from files or links (a GitHub file, or a GitHub folder: all its prep-app JSON files, or a pack folder with its `pack.md`): prep-app JSON (`[{ id, objectiveId, front, back }]`, a subtopic per objective or per task; `objectives` or `areas` lists instead of `objectiveId` work too, and code cards with `code`, `output` and `raises` show the code on the front and what it prints or raises on the back. Their text is plain text with `` `code` `` spans, so Markdown characters in it are escaped. Subtopics are named from the app's `src/content/blueprint.ts`, which is loaded with a GitHub link or can be chosen together with the JSON files), single-page flashcard apps (`.html` with `GROUPS`, `DECKS` and `CARDS` lists; Tableau field pills `[[…]]` and `{{…}}` become code), CSV/TSV (`front, back[, subtopic]`, as exported by Anki or Quizlet) and pack files (`.zip` of a pack folder, from "Download pack"). Imported packs start hidden.

A pack loaded from a link keeps it in `pack.md`, so the editor can check it for changes and pull them (new and changed cards, renamed subtopics; cards only in the pack stay unless you choose to delete them). It can also be added by hand to a pack that was imported before:

```yaml
importedFrom: { url: https://github.com/mhoffmann-wbs/PCEP_prep/tree/main/src/content/flashcards, grouping: objective }
```

`grouping` (`objective` or `task`) is for prep-app JSON only; the link must start with `https://`.

## Datasets

A folder `datasets/<id>/` with a `dataset.yml` and either a MySQL dump (as `mysqldump` writes it) or data files. The site converts a dump to SQLite when it's built and zips data files; students download a dataset once (it's cached in their browser).

```yaml
title: Museum paintings
description: Optional, shown above the warmup's tables.
source: Where the data comes from and its licence.
dump: atlas.sql
```

```yaml
title: Food preferences
source: Survey in a class, anonymised.
files: [food-preferences.csv]   # .csv, .tsv, .json or .txt in this folder
```

- A dump's tables, keys (as indexes) and views carry over; stored functions and procedures don't (SQLite has none), and the build says so. SQL warmups need a dump.
- Python warmups read a dataset's files under `/data/` (`pd.read_csv("/data/food-preferences.csv")`); a dump is there as `/data/<id>.sqlite`.
- The repository is public: no names or other personal data. Keep datasets small: students download all of it.
- Instructors can also add and change datasets in the app (Warmups → Datasets): upload a dump, data files, or CSV files and Excel workbooks that become SQL tables (a generated dump: names in snake_case, columns typed as `BIGINT`, `DOUBLE` or `TEXT`, empty cells `NULL`).

## Warmups

Extra front matter: `language` (`sql`, the default, or `python`), `dataset` (a folder in `datasets/`), `set` (a set from `sets.yml`; lists can be filtered by it), `series` (warmups with the same series are linked, e.g. one per course day), `order` (the position in the series, or in the set), `timeout` (seconds a run may take; 15 for SQL, 30 for Python) and, for Python, `packages` (loaded before the first run: Pyodide's own such as `pandas`, `numpy`, `scikit-learn`, `matplotlib`, `scipy`, others such as `seaborn` from PyPI).

Text before the first task is the introduction; a `### Setup` there is code run before every task (for example a temporary table several tasks use). Each task is a `##` heading with an id (`npm run content:ids` adds missing ones; never change them):

````markdown
## Baroque paintings below average {#t-9uic}

Which Baroque paintings were ever sold below the average price? Show each painting's name once.

### Hint

Join `works` and `product_prices` on `work_id`.

### Starter

```sql
SELECT
```

### Solution

```sql
SELECT DISTINCT `name`
FROM works
JOIN product_prices USING(work_id)
WHERE style = 'Baroque'
	AND sale_price < (SELECT AVG(sale_price) FROM product_prices);
```

### Alternative solution

```sql
-- with the average from the first task
SELECT DISTINCT `name` FROM works JOIN product_prices USING(work_id) WHERE style = 'Baroque' AND sale_price < 413.5962;
```
````

- Text below the heading is the task; `### Hint`, `### Starter` (code in the editor at first), `### Setup` (run before this task), `### Solution` and any number of `### Alternative solution` sections follow.
- "Check" compares the student's result with the solution's: rows in any order, column names ignored. Heading attributes change that: `check=result-ordered` (order matters), `check=none` (no check; students mark the task done), `tolerance=0.5` (numbers may differ this much, e.g. when rounding is up to the student), `columns=names` (match columns by name). Say in the task which columns the result should have, or correct answers won't match.
- Alternative solutions must give the same result as the solution; `npm test` runs them all on the dataset.
- Students' MySQL runs on SQLite in the browser: common date and string functions, `CREATE TEMPORARY TABLE … AS (…)`, `SHOW TABLES` and `DESCRIBE` work; stored procedures, user variables and `INTERVAL` arithmetic don't, and dividing two integers rounds down (`5/2` is 2).

The course's SQL scripts (one `-- SQL-2 Warmup: …` block per day, numbered task comments, and optionally the same with solutions after `-- 1.` markers) can be imported in the app (Warmups → Import warmups).

### Python warmups

Like a notebook: the setup runs first, then every task in one shared namespace, so task 3 can use the variables of tasks 1 and 2. Students run tasks in order ("Run all above" helps after a restart); the last expression of a task is shown (DataFrames as tables), and matplotlib or seaborn figures appear below it.

````markdown
---
id: kmeans-food-preferences
title: K-means on food preferences
courses: [data-science]
topics: [python, clustering]
language: python
dataset: food-preferences
packages: [pandas, scikit-learn, matplotlib, seaborn]
---

Introduction.

### Setup

```python
import pandas as pd
foods_df = pd.read_csv("/data/food-preferences.csv", index_col="student")
```

## Scale the food data {#t-sc02 check=variable:scaled_data}

Fit a `StandardScaler` to `foods_df` and transform it. Call the result `scaled_data`.

### Starter

```python
# Your code here
```

### Solution

```python
scaled_data = scaler.fit_transform(foods_df)
```

## Loop over k {#t-bn06 .bonus}

…

### Check

```python
assert list(scores_df["k"]) == list(range(2, 8)), "scores_df should have one row for every k from 2 to 7."
```
````

- Checks (heading attribute `check=`): `none` (the default: students mark the task done), `variable:<name>` (the student's variable is compared with the one the solutions produce: numbers with `tolerance=`, absolute, lists, arrays, pandas Series and DataFrames; types that hold the same data, such as a list and an array, count as equal), `output` (what the code prints must match the solution's, line by line) or `assert` (a `### Check` block of asserts runs on a copy of the student's variables; the assert's message is what students see; a `### Check` alone implies `check=assert`).
- For `variable` and `output`, the solutions of the earlier tasks run in their own namespace up to this task. Fix randomness (`random_state=42`) and say in the task which variable to use, or correct answers won't match. When a task leaves choices open (which scaler, how many clusters), check with asserts instead.
- `.bonus` tasks are optional: they don't count towards 100 %.
- `npm test` runs every solution in order and checks it against its own task's check (Pyodide under Node; packages are downloaded once into `node_modules/.cache/pyodide/`).
- Reading data from URLs works only where the server allows it (CORS); snapshot the data into a dataset instead.

Jupyter and Colab notebooks (`.ipynb`, or Jupytext `.py` files with `# %%` cells) can be imported too: Markdown headings like `Exercise 1: …`, `Task`, `Question 1: …`, `Aufgabe` or `Bonus: …` start tasks (a missing space after the `#` is fine; in a notebook without such headings, numbered ones like `1. …` do), cells after a `Hint` heading become the hint, code cells in a task the starter, code before the first task the setup. A second notebook with solutions is matched by task order; the editor's "Solutions from a notebook" adds them to a warmup later the same way. When the setup reads URLs (Google Drive links included), the importer replaces them with files under `/data/`: copies in a new dataset in the same pull request (downloaded, or uploaded when the server refuses), or files of a dataset that is already in the library.

## Badges

`badges.yml` lists the badges students can earn. Each has an `id` (never change it: earned badges are stored by id), an `icon`, an English and German `name` and `description`, and one `rule` from a fixed set, so a new badge needs no code:

```yaml
- id: sql-warmups
  icon: medal
  name: { en: SQL series, de: SQL-Reihe }
  description: { en: Finish every SQL warmup of the series., de: Schließe alle SQL-Warmups der Reihe ab. }
  rule: { type: series, series: sql-warmups }
```

| Rule | Fields | Earned when |
|---|---|---|
| `completed` | `contentType` (optional: `quiz`, `cards`, `warmup`, `material`), `count` | that many items are done (a pack is done when every card is learned) |
| `live` | `count` | the student took part in that many live quizzes to the end |
| `streak` | `days` | they practised on that many days in a row (their best streak counts) |
| `series` | `series` (optional: any series) | every item of the series is done (warmups' `series`) |
| `topic` | `topic` (optional: any topic), `percent`, `questions` | at least `questions` quiz questions in the topic were answered, `percent` % or more of them correctly |
| `xp` | `xp` | the student has collected that much XP |
| `game` | `mode` (optional: any game mode, e.g. `teams`), `result` (`played` or `won`), `count` | they played that many live games to the end, or won them with their team |

Icons: `award`, `trophy`, `medal`, `star`, `flame`, `zap`, `radio`, `layers`, `code`, `target`, `book-open`, `graduation-cap`. `npm run content:check` reports unknown topics, duplicate ids and series without items.

## Deleting content

Delete an item with **Delete** on its page in the app: the pull request removes its files (a pack's folder, a quiz's `quizzes/images/<id>/`, an original quiz's translations) and appends it to `deleted.yml`:

```yaml
- key: quiz:uml-basics      # content key, <type>:<id>
  title: Unsupervised ML basics
  deleted: 2026-12-07
```

Deleting by hand works the same way: remove the files and add the entry. Never remove an entry. Once the change is deployed, the app removes the item's assignments, results, reports, live sessions and every student's progress and attempts, and `npm run content:check` refuses a new item with a listed id (it would inherit the old one's data, and the cleanup would remove its own).
