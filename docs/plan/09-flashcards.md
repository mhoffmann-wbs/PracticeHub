# Step 9 — Flashcards

Goal: flashcard packs per topic with subtopics, studied with spaced repetition, importable from the existing prep apps' formats, publishable by instructors.

## Pack format

```
content/flashcards/<packId>/
  pack.md            # front matter + optional intro; lists subtopics in order
  <subtopicId>.md    # the cards of one subtopic
  images/            # optional
```

`pack.md` front matter (common fields plus):

```yaml
subtopics:
  - { id: exam, title: Exam format and strategy, group: Getting started }
  - { id: conn, title: Live connections and extracts, group: "1 · Connecting to & preparing data" }
```

`group` is optional and only groups subtopics visually (the Tableau format's `GROUPS`). Subtopics are one level deep.

`<subtopicId>.md`: no front matter needed (an optional one may override `topics`). One card per `##` heading:

```markdown
## What does `df.groupby("city")` return? {#c-01}
A `DataFrameGroupBy` object. Nothing is computed until you aggregate (`.mean()`, `.agg(...)`).

## {#c-02}
Front with code:

    df.loc[df["a"] > 1, "b"]
???
Selects column `b` for the rows where `a` > 1, as a Series.
```

The heading text is the front; if the heading is empty, the front is the body up to a line `???`. The back is Markdown (lists, code, bold, images).

## Study modes

- **Spaced repetition** (default) with `ts-fsrs`: "Study" serves due cards first, then new cards (daily new-card limit per pack, default 20), with Again / Hard / Good / Easy. Keyboard: Space to flip, 1–4 to rate. A card counts as **learned** when its FSRS stability exceeds 21 days; pack progress = learned / total.
- **Browse**: flip through a subtopic in order or shuffled, no scheduling, with "mark as known".
- Choose which subtopics to include (all, or ticked ones), like the Tableau reference app.
- Review state per pack in one Firestore document `progress/{uid}/items/cards:<packId>` (`details` holds the FSRS state per card id), cached locally so studying works offline.

## Importers (`src/content/importers/`)

Each importer produces a pack draft opened in the flashcard editor; by file upload or by URL (GitHub `blob` URLs are rewritten to `raw.githubusercontent.com`, which allows cross-origin reads).

- **Prep-app JSON** (fixture `tests/fixtures/flashcards/clf-c02-1.1.json`, source `https://raw.githubusercontent.com/mhoffmann-wbs/CLF-C02_prep/refs/heads/main/src/content/flashcards/1.1.json`): an array of `{ id, objectiveId, front, back }`. Cards are grouped into subtopics by `objectiveId`; the original `id` is kept as the card id (sanitised). Several files (one per exam domain such as `1.1`, `1.2`) can be imported into one pack.
- **Single-page HTML app** (fixture `tests/fixtures/flashcards/tableau-excerpt.html`, source `https://raw.githubusercontent.com/Samaardi/Tableau-Desktop-Foundation-Exam-Prep/refs/heads/main/index.html`): a `<script>` with `const GROUPS = [{ name, weight?, decks: [deckId] }]`, `const DECKS = [{ id, name, short }]` and `const CARDS = [[deckId, question, answerMarkdown], ...].map(...)`. The importer extracts the three array literals as text and parses them as JSON (never executes the script). Decks become subtopics, groups become subtopic groups, card ids are generated from a hash of the question (as the original does). The pack title comes from `<title>`.
- **CSV/TSV** (Anki and Quizlet exports): `front,back[,subtopic]`, delimiter auto-detected.
- **Pack file**: a zip of the pack folder, for sharing between instructors without GitHub.

## Editor and publishing

- Flashcard editor: pack metadata, subtopic list (add, rename, reorder, group), cards in a table-like list with front/back Markdown fields and preview, move cards between subtopics, duplicate detection on import.
- Instructors publish as a PR (step 6 service, several files per PR). Imported packs default to `visibility: hidden` until the instructor makes them public.
- Students can import a pack for themselves (browser only, like student quizzes).

## Seed content

- Import the CLF-C02 prep cards as a pack.
- The Tableau Desktop Foundations cards (by Samaardi) were at first not copied into the repo, only linked from the learning material. They are now imported as a hidden pack (`tableau-desktop-foundations-samaardi`, credited to Samaardi) until permission to publish them is confirmed; the repo has no licence.

## As built

- Packs are built by a folder-aware content type; the folder name must equal the pack id. Images in pack folders aren't supported yet (cards link images by URL); see "Ideas not yet scheduled" in PLAN.md.
- Review state is stored per card with its own change time and also cached in the browser at every rating: the progress queue writes at most every 30 s, and a write started while the page unloads doesn't reliably finish, so without the cache a reload could forget the last ratings. Copies are merged card by card, newest first.
- The queue shows truly due cards first, then new cards, then learning cards coming up in the next 20 minutes (Anki's "learn ahead"), so a card just rated doesn't come straight back.
- Links to GitHub folders import every prep-app JSON file in them (or a whole pack folder with its `pack.md`), listed through GitHub's API. Prep-app JSON can become one subtopic per objective or per task (objective ids minus the last part), chosen on the import page.
- Browse mode's "I know this" is a flag on the card's state; it doesn't change scheduling.
- Imported packs keep their subtopic ids; new subtopics get one from their title. Editing a library pack publishes only changed files (and deletes the files of removed subtopics); changes on main show as a conflict on `pack.md`.
- Prep apps differ in their card files: besides `objectiveId`, Tableau-DF uses an `objectives` list and LE-010 an `areas` list (the first entry places the card), and PCEP's code cards add `code`, `output` and `raises`. Code goes on the front as a fenced block (Python unless the card has a `language`), the output and exception above the explanation on the back.
- Subtopic and group titles ("2.2.1 Create condition-controlled loops using while", group "2.2 Iterative Execution") come from the app's `src/content/blueprint.ts`, fetched from beside the GitHub folder or file (or chosen with the JSON files). It is tokenised, never run, and `{ id, title }` objects, `task('1.1', 'Title', [bullets…])` helper calls (bullets numbered 1.1.1, …) and `'2.2': 'Title'` records give the titles; this covers all six prep apps (AIF-C01, CLF-C02, DP-900, LE-010, PCEP, Tableau-DF) except LE-010's v1.6-only areas, which keep their ids.
- Packs loaded from a link store it as `importedFrom: { url, grouping? }` in `pack.md`. The editor's Source panel imports the link again and compares card by card (`src/content/cards/sync.ts`): new cards join the subtopic holding their neighbours from the source (so a pack grouped differently still works), changed cards are replaced in place (ids and review progress stay), subtopics whose title or group differ can be renamed, and cards only in the pack are listed unticked, since they may have been added in the app. Pulled changes land in the draft and are published or saved as usual; the pack's own title, courses, intro and order stay. Pack pages link to the source.
- The CLF-C02 seed pack (`content/flashcards/aws-cloud-practitioner/`, 527 cards) was generated with the prep-app importer and then grouped by exam task (19 subtopics in 4 domain groups) rather than by objective, which would have meant about a hundred tiny subtopics.
- The prep apps show card text as plain text with `` `code` `` spans and line breaks, not Markdown. The importer converts it (`plainToMarkdown`): outside code spans it escapes what Markdown or the renderer's typographer would change (`(c)` → ©, `--` → –, a leading `1.` → list, `*`, `_`, `[`, `<`), and single line breaks become hard breaks. The single-page HTML format's text is Markdown-like already (`deckMarkdown`): its Tableau field pills (`[[discrete]]`, `{{continuous}}`) become code spans and its line breaks hard breaks.
- All prep apps with flashcards (CLF-C02, PCEP, Tableau-DF, DP-900, AIF-C01, LE-010) and Samaardi's deck were imported through the GitHub folder or file links (CCDV-F has no flashcards). Every card was compared with its source as rendered (the source apps' renderer against `renderMarkdown`), and so was its place in the subtopics.

## Acceptance

- Both fixtures import into valid packs with the right subtopics and card counts.
- A study session updates due dates; reloading resumes the same queue; progress shows learned/total.
- Unit tests for the parsers and the scheduling wrapper.
