# Step 33 — Tutorials for students and instructors

Goal: two tutorials in the app, one for students and one for instructors, with one page per feature or topic, showing what the screens look like with rendered examples instead of screenshots. They are kept up to date with every change to the app.

Decided with the instructor (December 2026): both tutorials in English and German, like the UI; "screenshots" are the app's own components rendered with demo data, so they follow the language, the theme and every change to the components; a rule in CLAUDE.md makes updating the tutorials part of every feature change.

## Scope

- A **Guide** section (`src/sections/guide/`, path `guide`): an overview with both tutorials and their pages, and one page per topic (`/guide/students/<page>`, `/guide/instructors/<page>`) with the tutorial's contents beside it and links to the previous and next page. The student tutorial is open to everyone, signed in or not (`PUBLIC_ROUTE`); the instructor tutorial is shown only to instructors (others see only "For students", and instructor pages show not found). Reached from a help button in the top bar.
- **Pages** are Markdown files per language: `src/sections/guide/pages/<lang>/<audience>/<page>.md`, starting with a `# Title`. Their order, and which app sections each page covers, are listed in `src/sections/guide/pages.ts`. Pages link to each other (`#/guide/students/flashcards`) and to the app (`#/flashcards`).
- **Rendered examples**: a line `::example <id>` in a page shows an example from `src/sections/guide/examples/`: real components of the app (question views, live charts, leaderboards, the quiz board, race, boss, bingo card, badges, result tables, dashboard parts) with demo data, in a frame that looks like a screenshot and can't be clicked (`inert`). Demo data is typed against the app's own types and demo quizzes are written in the quiz file format and parsed with `parseQuiz`, so a change to a component or format shows up in the tutorial, and a breaking change fails the typecheck or the tests.
- **Student tutorial**: getting started (account, batch, guest, navigation, install), Today (streaks, XP, badges), quizzes (self-paced, timed, history, own quizzes), live quizzes (joining, answering, reactions, Q&A, confidence bets, voice, video and chat), game modes, flashcards, warmups, material and search, progress, reporting problems, account and privacy.
- **Instructor tutorial**: getting started (instructor role, GitHub link), batches, sharing content and timed quizzes, the dashboard, creating content and publishing, importing, running live quizzes, game modes, the reports inbox.
- **Checks** (`src/sections/guide/guide.test.tsx`): every page in the manifest exists in both languages and nothing else does; both languages have the same examples in the same order; every example exists and renders; links to guide pages point to existing pages; every section of the app (except the dev gallery and the guide) is covered by at least one page.
- **Rule** in CLAUDE.md: a change that adds or changes a feature updates the pages that describe it in both languages (and adds a page and a manifest entry for a new section), and updates the examples when a component they show changes.

## As built

- **Section** `guide` with `nav.placement: 'top'` (a new `SectionNav` option: the entry is a help button in the top bar, for everyone, signed in or not, instead of a side and bottom navigation entry). `/guide` lists both tutorials for instructors (theirs first) and only the students' for everyone else; a page has the tutorial's contents beside it (below on phones) and the previous and next page under it.
- **Pages**: 11 for students (getting started, Today, quizzes, live quizzes, game modes, flashcards, warmups, material and search, progress, reports, account) and 9 for instructors (getting started, batches, sharing and timed quizzes, dashboard, creating and publishing content, importing, live quizzes, game modes, reports inbox), in English and German, loaded per tutorial.
- **Examples** (23, `examples/`): the quiz player, feedback and every question type, a question in the file format next to its rendering, calibration, question statistics, live chart and leaderboard, team scores, quiz board, race and tug of war, boss, bingo card, streak and XP, badges, a flashcard before and after flipping (with real FSRS intervals), a warmup task with code and result, the dashboard legend, weak topics and a report. They render in an `inert` frame; the quiz feedback panel doesn't scroll itself into view there.

Covered by `src/sections/guide/guide.test.tsx` (pages, languages, examples, links, coverage of every section; every example renders in both languages), `src/app/routes.test.tsx` (top-bar entries) and `tests/e2e/guide.spec.ts` (signed out: overview, a page with a rendered board, the pager, switching to German; signed in: the help button; desktop and phone).

## Out of scope

- Interactive walkthroughs inside the real pages (tooltips, tours).
- Screenshots as image files.
