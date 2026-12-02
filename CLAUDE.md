# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

Early build: steps 1–16 are done (app shell, design system, i18n, section registry, CI/CD; content pipeline, catalog, search, read-only learning material; accounts, batches, instructors, Firestore security rules; progress tracking; self-paced quizzes with player, history, editor, sharing and Mentimeter import; publishing from the app as GitHub pull requests; hidden content shared with batches, timed quizzes with re-scored results; live quizzes with presenter view, host controls, leaderboard, reactions and Q&A; flashcard packs with spaced repetition, browsing, importers and an editor; SQL warmups on a museum dataset that run in the browser (sql.js), with checking, importer and editor; Python warmups in Pyodide with a notebook namespace, plots, variable/output/assert checks, a notebook importer and CSV datasets; the instructor dashboard with a students × items overview, student and item pages, weak topics, inactive students and CSV exports; the Today page with due, continue, new and suggested items, flashcards due across packs, streaks, XP and badges; problem reports on questions, cards and tasks with an instructor inbox, editor links and replies; peer-to-peer voice, video and chat in live sessions over Trystero, with host controls and a chat transcript; an installable app (PWA) whose service worker keeps the shell and every flashcard pack for offline use). Steps 17–19 are built too: guest mode (joining a batch with an alias, without an account), turning a guest into an account with their progress, and the dataset editor (upload a dump, CSV files or a workbook, converted and checked in the browser, published as a pull request). Steps 20–26 come from the former ideas list; done so far: 20 (a celebration when a badge is earned while practising), 21 (images in flashcard packs: an `images/` folder, checked and published by the build, shown offline, uploaded in the editor) and 22 (Anki export: an `.apkg` built by the SQL worker). New work comes from the plan's "Ideas not yet scheduled". The step-by-step plan is [docs/PLAN.md](docs/PLAN.md), with one file per step in [docs/plan/](docs/plan/) and the cross-cutting design in [docs/architecture.md](docs/architecture.md). Work through the steps in order, mark them done in PLAN.md as they land, add new ideas to its "Ideas not yet scheduled" section, and keep this file and the architecture doc in step with the code.

## Commands

```bash
npm install
npm run dev                            # Vite dev server; component gallery at #/dev/ui (dev only)
npm run build                          # typecheck + production build into dist/ (base path from VITE_BASE, default /)
npm run preview                        # serve dist/ locally
npm run lint
npm run typecheck
npm test                               # Vitest unit tests
npx vitest run src/app/routes.test.tsx # one test file
npx vitest run -t "test name"          # one test by name
npm run test:e2e                       # Playwright: builds with VITE_BASE=/PracticeHub/ and tests desktop + phone
npx playwright install chromium        # once, before the first e2e run
npm run content:check                  # validate content/ (file:line errors); CI runs it
npm run content:ids                    # add missing ids to content files in place
npm run import:mentimeter -- export.xlsx content/quizzes/x.md --title "Title" --strip-hints   # Mentimeter export → quiz file
node scripts/icons.ts                  # re-render public/icons/ from public/favicon.svg (commit the PNGs)
npm run signaling                      # local signalling relay for voice/video/chat; then VITE_SIGNALING_URLS=ws://127.0.0.1:8787 npm run dev
npm run rules:build                    # regenerate firestore.rules after editing scripts/rules/firestore.rules.tmpl or content/instructors.yml (commit it)
npm run test:rules                     # security rules tests against the Firestore emulator
npm run emulators                      # local Auth + Firestore emulators (keep running), then:
npm run emulators:seed                 #   test accounts (password practice-hub-2026), batch DS-2026-09 (batch password practice2026, guests allowed), a class of 30 in DS-2026-11
VITE_USE_EMULATORS=1 npm run dev       #   the app against the emulators
```

The emulators, `test:rules` and `test:e2e` (which starts the emulators itself) need Java 21+ on the `PATH` (Homebrew: `export PATH=/opt/homebrew/opt/openjdk@21/bin:$PATH`). The e2e suite builds from the frozen test content in `tests/fixtures/content/` (not `content/`, so real content edits never break tests), signals voice and chat through a local relay (`scripts/signalingRelay.ts`, started by Playwright) with Chromium's fake microphone and camera, and seeds its own data (`scripts/emulatorSeed.ts`); the seeded instructor is `instructor@practicehub.test`, recognised through a linked fake GitHub account with id `1001` (`TEST_INSTRUCTOR_GITHUB_IDS` in `scripts/rules.ts`). Instructors are an allowlist of GitHub accounts (`npm run instructors:add -- <login>`); never put emails in the repo.

CI (`.github/workflows/ci.yml`) runs lint, unit tests, build and e2e on PRs and pushes to `main`; `deploy.yml` deploys `main` to GitHub Pages (Pages source must be "GitHub Actions").

## What this is

PracticeHub: a practice platform for Data Science, Data Analytics and Cloud students with Mentimeter-style quizzes (self-paced, timed, live), spaced-repetition flashcards, Python/SQL warmups that run in the browser, and learning material. Instructors create content in the app (publishing opens a GitHub pull request) or write it directly in `content/`, share it with batches, run live quizzes and track progress.

Static site on GitHub Pages; content as Markdown with YAML front matter in the repo; accounts, batches, progress and live sessions in Firebase (Spark plan, no Cloud Functions). Stack: Vite, TypeScript, React, zod, i18next (EN/DE), ts-fsrs, fflate, CodeMirror 6, sql.js and Pyodide in Web Workers, Vitest, Playwright, Firebase Emulator Suite.

## Rules that apply everywhere

- **Subagents run on Sonnet** (`model: "sonnet"`) whenever that is reasonable: searches, reviews, doc updates. Use a stronger model only for work that needs it.
- Boundaries: only `src/data/` imports Firebase, only `src/live/net/` imports Trystero and only `src/runners/` creates workers (all ESLint errors elsewhere); only `src/publish/` calls the GitHub API. Everything from outside is `unknown` until parsed with zod.
- Keep the Firebase SDK out of the initial bundle: code that runs in the shell imports only `src/data/session.ts`, `config.ts`, `errors.ts` and `actions.ts` (dynamic-import wrappers); modules that import `firebase/*` may only be imported from lazily loaded pages or via dynamic import. Check the build output's `index-*.js` size after touching `src/app/`.
- Content editors publish through `src/publish/` (`PublishDialog`, `validateContentFile`/`validateContentFiles` for multi-file items such as flashcard packs, `useDraft`, `editorParts`); they write the canonical file format via the type's serializer, so diffs stay minimal. YAML written by hand-rolled serializers uses `stringify(value, { lineWidth: 0 })` (no folded lines). End-to-end tests fake GitHub with `tests/e2e/github.ts`.
- Every Firestore read or write is checked by the rules in `scripts/rules/firestore.rules.tmpl` (deny by default, strict field lists, `request.time` for timestamps). New collections need rules and tests in `tests/rules/` in the same change, and student data must be added to `exportMyData`/`deleteMyAccount` in `src/data/account.ts`.
- Guests (step 17) are anonymous Firebase users in one batch: a signed-in session with `session.guest` set. Anything that writes student data must handle them: progress goes through `useItemProgress` and friends (kept in the browser for guests, `src/data/guestProgress.ts`), self-paced attempts through `saveAttempt`; features that need an account (profile, reports, joining batches) hide for guests, and the rules refuse them (`hasAccount()`). Show people's names to instructors with `PersonName` (`src/ui/`), passing `guest`.
- Pages that need no account (sign-in, privacy) set `handle: PUBLIC_ROUTE`; all other routes are behind sign-in when Firebase is configured.
- Hidden content is visible only through assignments: lists use `visibleEntries(catalog, useContentAccess())` and item pages wrap their content in `CatalogItem` (`src/catalog/`) instead of looking the entry up themselves. Assignment rules (status, deadline, release) live in `src/data/assignmentModel.ts`.
- Content pages record progress only through `useItemProgress` / `useActiveTime` (`src/data/progress.ts`), never by writing Firestore themselves: that keeps writes batched and rate-limited (at most one per item per 30 s) and the summary consistent. Report explicit actions (done, submitted) and call `flush()`.
- Live quizzes: the host's browser scores everything (`src/content/quiz/live.ts`, `src/sections/live/hostScoring.ts`) and writes results, scores and each participant's live attempt; students only write their own responses, reactions and Q&A. Section banners above every page (`Section.banner`) must stay light (no Firebase).
- Live voice, video and chat (`src/live/net/`, `src/live/av/`, UI in `src/sections/live/av/`) go through the `Transport` interface; peers are untrusted (zod on every message), create every channel synchronously right after joining, and trust host controls only from the Trystero user ids in the session's `avHosts`. Test multi-peer logic on a `MemoryHub`; nothing of it is stored in Firestore except `avSecret` and `avHosts`. Trystero packages are pinned to one exact version.
- Sections plug in through the registry: a folder in `src/sections/<name>/` exporting a `Section` (`src/app/section.ts`) and one line in `src/app/sections.ts`. The shell builds routes and navigation (side nav on desktop, bottom nav on phones) from it; adding a section must not require layout changes. Extend the `Section` interface when a step needs a new hook (progress, dashboard columns, Today items) rather than special-casing sections in the shell.
- Styling: CSS modules on the tokens in `src/ui/tokens.css` (light and dark, course colours); no hard-coded colours in components. Shared components live in `src/ui/` and are shown in the dev gallery (`src/sections/dev-ui/`); add new ones there. Markdown is rendered only through `src/ui/Markdown.tsx` (raw HTML disabled).
- Full-page states (placeholders, not found) use `EmptyState` with `headingLevel={1}`, so every page has one `h1`; set the tab title with `usePageTitle`.
- Content items, questions, cards and tasks have stable ids; progress is keyed by them. Never renumber or regenerate existing ids.
- Content: `src/content/` is Node-safe (no DOM, no Vite APIs, explicit `.ts` import extensions) because `scripts/` runs it under plain Node; browser code for content goes in `src/catalog/`. A new content type is a `ContentTypeDef` in `src/content/types/` registered in `types/index.ts`, plus a `contentTypes` entry on the section that shows it. Keep schemas the app loads (`*Item.ts`, `schema.ts`, `vocabSchema.ts`) free of the YAML parser. Formats for authors are documented in `content/README.md`; update it with every new type. Details: [docs/architecture.md](docs/architecture.md#content-pipeline).
- Datasets in `content/datasets/<id>/` are MySQL dumps, converted to SQLite at build time, or text data files, zipped for Python's `/data/` (`scripts/datasets.ts`); the dataset editor writes them through `serializeDatasetFile` and checks dumps with `inspectDump` in the SQL worker; never commit binary data or personal data. SQL and Python run only in workers (`src/runners/`); `sqlCore.ts` and `pythonCore.ts` are shared with Node tests (`scripts/python.ts` loads Pyodide there; packages are downloaded once into `node_modules/.cache/pyodide/`), so they and what they import use explicit `.ts` extensions. Pyodide is pinned through the npm package and loaded from jsDelivr for that exact version. Warmup format changes go through `src/content/warmups/parse.ts` and `serialize.ts` together, and every solution must pass `scripts/warmups.test.ts`.
- Per-entry progress details (flashcard cards, warmup tasks) go through `useCachedDetails` (`src/data/progress.ts`, `detailsCache.ts`).
- Pack images: relative `images/<name>` links in card Markdown, resolved by passing `packImages(item)` to `Markdown` (`src/sections/flashcards/images.ts`); binary files reach the build as `SourceFile.bytes` and the publish API as `FileChange.bytes`.
- Flashcard review state goes through `useLibraryReview`/`useOwnReview` (`src/sections/flashcards/review.ts`): progress details plus a browser cache merged per card by change time. Pack format changes go through `src/content/cards/parse.ts` and `serialize.ts` together (they must round-trip, a test checks the fixture byte for byte).
- Correct answers must never appear in the built item JSON; they go to the `.key.json` files (`splitQuiz`; a test checks it). Quiz logic lives in `src/content/quiz/` (Node-safe); every format change goes through `parse.ts` and `serialize.ts` together (they must round-trip) and `content/README.md`.
- Effects use block bodies (`useEffect(() => { … })`) or `void`: an expression body returns its value to React as the cleanup (ESLint enforces this).
- Keep Firestore reads and writes cheap (debounced progress, one summary document per student, see [docs/architecture.md](docs/architecture.md#quotas)). Dashboard views find a batch's students through `summaries/{uid}.batches` (kept up to date by the student's session), not the members collection; drill-down reads happen only on the page that needs them.
- The Today page collects items from `Section.today` (`src/app/today.ts`: a lazily loaded `TodayPart` with a `useItems(ctx)` hook); add a section's items there, not in `src/sections/home/`. Streaks, XP and badges live in `summaries/{uid}.game` and are computed by `src/data/gameModel.ts` (pure, local days): practice reports `ProgressChange.game` through `useItemProgress`, and `writeProgress` applies it. Badges are defined in `content/badges.yml` (fixed rule types in `src/content/badgeSchema.ts`).
- Problem reports: views that show questions, cards or tasks of library content put a `ReportButton` (`src/sections/reports/`) under each one (quiz pages set the key through `ReportTarget`); editors select the reported item from `?item=` (`useReportLink`, `useRevealItem` or `selectInSource` in `src/publish/editorParts.tsx`). Reports are written only through `createReport` (one transaction with the rate-limit counter the rules require).
- Content types add dashboard parts through `SectionContentType.dashboard` (`src/app/dashboard.ts`: `StudentItem`, `ItemInsights`), not by special-casing types in `src/sections/batches/`. CSV exports go through `src/lib/csv.ts` / `CsvExport`.
- Every UI string in `src/i18n/locales/{en,de}.json`; hash routing; assets via Vite imports or `import.meta.env.BASE_URL` (the base path comes from the deploy workflow, the repo owner isn't fixed).
- Browser storage keys start with `ph.` and are zod-validated on load.
- The service worker (`src/pwa/sw.ts`, built to `sw.js` by `scripts/vitePluginPwa.ts`) registers only in production builds. It may import only `src/pwa/swRoutes.ts`, which nothing else imports (the build fails otherwise). What it precaches follows `PRECACHE_MODULES`: a page that must work offline needs its module listed there. E2E tests block service workers except `tests/e2e/pwa.spec.ts`.

## Related projects

`../DataScienceEscapeRooms` (same author, same stack) has the Pyodide/sql.js runners, answer hashing, i18n parity test, deploy workflow, and the Trystero networking and A/V code that steps 10, 11 and 15 port. Copy and adapt; don't link the projects.

`tests/fixtures/` holds the original example inputs (Mentimeter export, flashcard formats, SQL and notebook warmups) for the importer tests; see its README.
