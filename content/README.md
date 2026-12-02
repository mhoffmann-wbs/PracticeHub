# Content

Everything students practise lives here as files. Instructors can also create and edit quizzes, flashcard packs and material pages in the app (Publishing); that opens a pull request with the same files. The app builds them into its catalog; `npm run content:check` validates them (CI runs it on every pull request), and `npm run content:ids` fills in missing ids.

- `site.yml`: site title and default content language.
- `courses.yml`: course tags. A new course also needs a colour token `--course-<id>` in `src/ui/tokens.css`.
- `topics.yml`: topic tags, each belonging to one or more courses. Content may only use listed tags; add new ones together with the content that needs them.
- `instructors.yml`: the instructor allowlist as GitHub accounts (login, numeric id, name). Add one with `npm run instructors:add -- <github login>`, which also regenerates `firestore.rules`; commit both. Instructors link that GitHub account in their profile to be recognised.
- `materials/<id>.md`: learning material pages.
- `quizzes/<id>.md`: quizzes.
- `flashcards/<id>/`: flashcard packs, one folder each.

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
visibility: public          # public | hidden (hidden items appear only when shared with a batch: "Share with batch…" on the item's page)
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

Extra front matter: `modes: [self, timed, live]` (where the quiz may be used; default all), `shuffleOptions: false` (keep the option order), `timePerQuestion: 30` (seconds in live mode), `passPercent: 70`.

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
- Text other than options and directives is shown with the question, e.g. a code block. Options may use inline Markdown such as `` `code` ``.
- The app downloads quizzes without the answers; the answers are in a separate file it loads only to check them. Both are public, like everything in this repository.

## Flashcard packs

A folder `flashcards/<id>/` (the folder name is the pack's id) with `pack.md` and one Markdown file per subtopic. Images aren't supported in the folder yet; link them by URL.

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

Packs can also be imported in the app (Flashcards → Import), from files or links (a GitHub file, or a GitHub folder: all its prep-app JSON files, or a pack folder with its `pack.md`): prep-app JSON (`[{ id, objectiveId, front, back }]`, a subtopic per objective or per task), single-page flashcard apps (`.html` with `GROUPS`, `DECKS` and `CARDS` lists), CSV/TSV (`front, back[, subtopic]`, as exported by Anki or Quizlet) and pack files (`.zip` of a pack folder, from "Download pack"). Imported packs start hidden.
