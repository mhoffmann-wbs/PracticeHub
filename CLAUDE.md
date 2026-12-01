# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

Planning is done; no application code exists yet. The step-by-step plan is [docs/PLAN.md](docs/PLAN.md), with one file per step in [docs/plan/](docs/plan/) and the cross-cutting design in [docs/architecture.md](docs/architecture.md). Work through the steps in order, mark them done in PLAN.md as they land, add new ideas to its "Ideas not yet scheduled" section, and keep this file and the architecture doc in step with the code. When step 1 lands, add the real commands (dev, build, lint, typecheck, test, single test, e2e, emulators) here.

## What this is

PracticeHub: a practice platform for Data Science, Data Analytics and Cloud students with Mentimeter-style quizzes (self-paced, timed, live), spaced-repetition flashcards, Python/SQL warmups that run in the browser, and learning material. Instructors create content in the app (publishing opens a GitHub pull request) or write it directly in `content/`, share it with batches, run live quizzes and track progress.

Static site on GitHub Pages; content as Markdown with YAML front matter in the repo; accounts, batches, progress and live sessions in Firebase (Spark plan, no Cloud Functions). Stack: Vite, TypeScript, React, zod, i18next (EN/DE), CodeMirror 6, sql.js and Pyodide in Web Workers, Vitest, Playwright, Firebase Emulator Suite.

## Rules that apply everywhere

- **Subagents run on Sonnet** (`model: "sonnet"`) whenever that is reasonable: searches, reviews, doc updates. Use a stronger model only for work that needs it.
- Boundaries: only `src/data/` imports Firebase, only `src/publish/` calls the GitHub API, only `src/runners/` creates workers (to be enforced by ESLint). Everything from outside is `unknown` until parsed with zod.
- Sections (quizzes, flashcards, warmups, material, live, dashboard, today) plug in through the section registry; adding a section must not require layout changes.
- Content items, questions, cards and tasks have stable ids; progress is keyed by them. Never renumber or regenerate existing ids.
- Correct answers must never appear in the built item JSON; they go to the `.key.json` files.
- Security lives in Firestore rules, generated from `scripts/rules/firestore.rules.tmpl` and `content/instructors.yml`; every rules change needs a rules test.
- Keep Firestore reads and writes cheap (debounced progress, one summary document per student, see [docs/architecture.md](docs/architecture.md#quotas)).
- Every UI string in `src/i18n/locales/{en,de}.json`; hash routing; assets via Vite imports or `import.meta.env.BASE_URL` (the base path comes from the deploy workflow, the repo owner isn't fixed).
- Browser storage keys start with `ph.` and are zod-validated on load.

## Related projects

`../DataScienceEscapeRooms` (same author, same stack) has the Pyodide/sql.js runners, answer hashing, i18n parity test, deploy workflow, and the Trystero networking and A/V code that steps 10, 11 and 15 port. Copy and adapt; don't link the projects.

`tests/fixtures/` holds the original example inputs (Mentimeter export, flashcard formats, SQL and notebook warmups) for the importer tests; see its README.
