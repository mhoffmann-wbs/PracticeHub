# Step 2 — Content pipeline, catalog, search and read-only learning material

Goal: content files in the repo become a validated catalog the app can browse and search. Learning material (the simplest type) proves the pipeline end to end.

## Scope

### Vocabularies

- `content/courses.yml`: exactly `data-science`, `data-analytics`, `cloud-computing`, `cloud-engineering` to start (more by PR later), each with EN/DE names and a colour token.
- `content/topics.yml`: starts minimal, with only the tags the seed content needs (e.g. `uml`, `kmeans`, `scaling`, `sql`, `ctes`, `window-functions`, `python`, `pandas`, `scikit-learn`, `aws`, `cloud-concepts`, `tableau`). Each has EN/DE names and the courses it belongs to. New tags arrive together with the content that needs them (step 6 adds a tag editor to the publishing flow). Unknown tags fail validation, so tags stay deliberate rather than growing into near-duplicates.
- `content/site.yml`: site title, default language.

### Pipeline

- `src/content/frontMatter.ts`: common front matter schema (see [architecture.md](../architecture.md#content-pipeline)).
- `src/content/markdown.ts`: shared parsing helpers: split front matter, split by `##` headings, read `{#id .class key=value}` attribute suffixes on headings, task-list items, fenced code blocks. Node-safe.
- `src/content/build.ts`: takes the files of `content/`, dispatches them to their type's parser (registered per content type, like sections), validates, and returns `catalog.json` and per-item JSON. Errors are reported as `file:line: message`.
- Vite plugin (`scripts/vitePluginContent.ts`) wrapping the same code: in dev it serves the output from memory, rebuilds on file changes and shows content errors in the error overlay; in builds it emits the output as assets and fails on errors. (Changed from the first plan, which wrote to `public/content/`: nothing generated sits in the repo folder.)
- `npm run content:check` (validation only) and `npm run content:ids` (adds missing ids in place). CI runs `content:check`.

### Catalog and search

- `src/catalog/store.ts` loads and zod-parses `catalog.json` once per page load, cached in memory and in `ph.catalog` for fast start and offline use.
- Browse page per section and a global search (MiniSearch over title, description, tags and question/card excerpts) with facet filters: type, course, topic, language. Results show type icon, course colour chips and topic chips.
- Tag pages: `/#/topic/<topicId>` lists everything with that tag across sections.

### Learning material (read-only)

- Type `material`: `content/materials/<id>.md`, common front matter plus optional `order` and `pinned`. Body is Markdown; links to external resources render as link cards when they stand alone on a line (title, domain, optional description in the following line).
- Material section: list (pinned first, filter by course/topic) and a page view with a table of contents.
- Seed: `content/materials/apps-and-prep.md` converted from `../mhoffmann-wbs/README.md` (the interactive apps and the exam-prep table), tagged per course, plus a link to Samaardi's Tableau Desktop Foundations flashcards (`https://samaardi.github.io/Tableau-Desktop-Foundation-Exam-Prep/`; check the URL) with credit to the author.
- Progress for material (opened, completed when scrolled to the end or marked done) is added in step 4.

## Acceptance

- An invalid file (unknown tag, duplicate id, missing title) fails `content:check` with a file and line.
- The seed material page renders in both themes and is found by search.
- Adding a new Markdown file to `content/materials/` and reloading the dev server shows it without code changes.
- Unit tests for the Markdown helpers and the material parser.
