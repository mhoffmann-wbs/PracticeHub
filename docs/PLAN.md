# Build plan

PracticeHub is a practice platform for Data Science, Data Analytics, Cloud Computing and Cloud Engineering students. Students work through quizzes (self-paced, timed or live in class), flashcard packs with spaced repetition, small Python and SQL warmup exercises that run in the browser, and curated learning material. Instructors create and import content (which turns into GitHub pull requests), share it with their batches, run live quizzes, and follow every student's progress.

It is a static site on GitHub Pages. Content lives in the repository as Markdown files; accounts, batches, progress and live sessions live in Firebase (free Spark plan).

This file tracks *what* gets built and in which order. Each step has its own file in [plan/](plan/) with scope, design and acceptance criteria. Cross-cutting design (stack, repository layout, content pipeline, data model, security) is in [architecture.md](architecture.md). Mark steps done here as they land and add new ideas to "Ideas not yet scheduled".

## Decisions

| Topic | Decision |
|---|---|
| Hosting | GitHub Pages via GitHub Actions: `github.com/mhoffmann-wbs/PracticeHub`, served at `mhoffmann-wbs.github.io/PracticeHub/`; base path and repo name come from the workflow, never hard-coded |
| Stack | Vite, TypeScript, React, zod, i18next, CodeMirror 6, Vitest, Playwright; plain CSS with design tokens, light and dark mode, no UI framework |
| Ownership | Markus's business accounts for now (GitHub, Firebase); may move to WBS. Handover: transfer the repo, add the WBS Google account as Firebase Owner (project and data stay), transfer or recreate the GitHub OAuth app; the Pages URL changes with it. The Firebase console is for admins; instructors get their role through `instructors.yml` |
| Data store | Firebase Spark plan: Authentication and Cloud Firestore (EU location); no Realtime Database (voice and video signal through public relays). No Cloud Functions (they need the paid Blaze plan) |
| Swappability | All Firebase access goes through `src/data/`; nothing else imports the Firebase SDK, so the backend can be replaced later |
| Student login | Email and password or GitHub (Firebase Auth). A student joins a batch with the batch password from the instructor; one student can be in several batches. Guests (step 17) join one batch with an alias through Firebase Anonymous Auth, if the batch allows it; their practice stays in the browser |
| Instructors | Allowlist of GitHub accounts in the repo (`content/instructors.yml`: login and numeric id, no emails). Instructors sign in with GitHub, or with email and password and link their GitHub account in the profile; the Firestore security rules (generated from the allowlist, deployed by the deploy workflow) recognise them by the linked account's id, and the app learns the role from the rules themselves. The same link later lets them publish content as pull requests. Instructors can read every student's data (the app shows them the batches they open); see [architecture.md](architecture.md#firebase-data-model) for why |
| Content → PR | Instructors sign in with GitHub through Firebase Auth's GitHub provider, which hands the app a GitHub token; the app creates branch, commit and pull request with the GitHub REST API. No server |
| Offline authoring | Content can be written directly in the repo; the same files the editors produce. CI validates every file |
| Content format | One Markdown file per quiz, flashcard subtopic, warmup and material page, with YAML front matter. Datasets stored next to the content in the repo |
| Visibility | Content is public or hidden (new content starts hidden); hidden content is listed only for batches it is shared with, and single quiz questions can be hidden from students. UI hiding only: the repo is public |
| Answers | Written in the source files (public, like the escape rooms' solutions). The build splits each quiz into the quiz without answers (what the app downloads) and an answer file, loaded only to check or score; no hashing (reviews need the plain answers) |
| Batches | Every logged-in student sees all public content. The batch groups students for instructors (members, progress) and decides which hidden, timed and live quizzes they get. Batch passwords are random 10-character codes (or the instructor's own, at least 8 characters), valid 30 days and extendable; archived batches can't be joined |
| Progress | Opened, completed and percentage per item; scores and per-question correctness; time spent and last activity; weak topics by tag |
| Quiz types | Info slide, single choice, multiple select, word cloud, scale, ranking, open text, numeric; live extras: reactions and anonymous Q&A |
| Quiz modes | Self-paced, timed (window set by the instructor), live (instructor-driven, results after each question or at the end, optional leaderboard with speed points). Every past attempt and live session can be revisited |
| Student-made quizzes | Kept in the browser (localStorage); shared as a link that carries the quiz, or as a downloadable file (same format as repo quizzes). Same editor as instructors will use; results stay in the browser. Instructors can add a shared quiz to the library (step 24) |
| Flashcards | Packs with subtopics, spaced repetition (FSRS) plus a browse mode; importers for the prep apps' JSON (with code cards and blueprint titles), the Tableau HTML format, CSV/TSV, by file or URL; imported packs can pull changes from their source |
| Warmups | SQL on SQLite (sql.js) with a MySQL-dump converter and MySQL function shims; Python on Pyodide with pandas, numpy, scikit-learn, matplotlib/seaborn and URL fetching. Optional automatic checking against the reference solution |
| Live communication | Live quizzes over Firestore realtime. Voice, video and chat peer to peer (Trystero, ported from DataScienceEscapeRooms), signalling through public Nostr relays; no Realtime Database (see [step 15](plan/15-live-av-chat.md#as-built)) |
| Names | Display name chosen at sign-up and editable; instructors also see the email. Students can hide themselves from leaderboards |
| Data protection | Use of Google/Firebase is already covered at WBS. Firestore stays in the EU; Firebase Authentication processes account data in the US. The app has a privacy page (step 3), and the Firebase project accepts Google's data processing terms |
| Language | UI in English and German; content in whatever language it is written in (front matter `lang`) |
| Order | Foundation, content pipeline, accounts, progress, then quizzes (self-paced → publishing → timed → live), flashcards, warmups, dashboard, engagement |

## Steps

Each step ends with typecheck, lint, tests and build passing, the step's acceptance criteria met, docs updated, and a git commit.

| # | Step | Status |
|---|---|---|
| 1 | [Foundation: scaffold, CI/CD, app shell, design system, i18n, section registry](plan/01-foundation.md) | done ✅ |
| 2 | [Content pipeline, catalog, search and read-only learning material](plan/02-content-pipeline.md) | done ✅ |
| 3 | [Accounts, batches, instructors and security rules](plan/03-accounts-batches.md) | done ✅ |
| 4 | [Progress tracking core](plan/04-progress-core.md) | done ✅ |
| 5 | [Quizzes, self-paced: format, player, history, Mentimeter import, student quizzes](plan/05-quizzes-self-paced.md) | done ✅ |
| 6 | [Publishing: GitHub sign-in, pull requests, editors for quizzes and material](plan/06-publishing.md) | done ✅ |
| 7 | [Hidden content, sharing with batches, timed quizzes](plan/07-visibility-timed.md) | done ✅ |
| 8 | [Live quizzes](plan/08-live-quizzes.md) | done ✅ |
| 9 | [Flashcards](plan/09-flashcards.md) | done ✅ |
| 10 | [Warmups: SQL](plan/10-warmups-sql.md) | done ✅ |
| 11 | [Warmups: Python](plan/11-warmups-python.md) | done ✅ |
| 12 | [Instructor dashboard](plan/12-instructor-dashboard.md) | done ✅ |
| 13 | [Today page, streaks, XP and badges](plan/13-today-gamification.md) | done ✅ |
| 14 | [Report a problem](plan/14-report-problem.md) | done ✅ |
| 15 | [Live voice, video and chat](plan/15-live-av-chat.md) | done ✅ |
| 16 | [Installable app with offline flashcards](plan/16-pwa.md) | done ✅ |
| 17 | [Guest mode: join a batch with an alias](plan/17-guest-mode.md) | done ✅ |
| 18 | [Guest to account](plan/18-guest-upgrade.md) | done ✅ |
| 19 | [Dataset editor: upload a dump, CSV files or a workbook, published as a pull request](plan/19-dataset-editor.md) | done ✅ |
| 20 | [Badge celebration while practising](plan/20-badge-celebration.md) | done ✅ |
| 21 | [Images in flashcard packs](plan/21-flashcard-images.md) | done ✅ |
| 22 | [Anki export of flashcard packs](plan/22-anki-export.md) | done ✅ |
| 23 | [Reports on whole items and material pages](plan/23-item-reports.md) | done ✅ |
| 24 | [Instructor-promoted student quizzes](plan/24-promote-quizzes.md) | done ✅ |
| 25 | [Voice and video: screen sharing, raised hands, speaking indicators](plan/25-av-upgrades.md) | done ✅ |
| 26 | [Reports closed when their pull request is merged](plan/26-reports-merged.md) | done ✅ |
| 27 | [Game modes: foundation, teams with their own chat and voice, team classic](plan/27-game-foundation.md) | done ✅ |
| 28 | [Quiz board: topic columns, point rows, steals and wagers](plan/28-quiz-board.md) | done ✅ |
| 29 | [Confidence bets in live quizzes](plan/29-confidence-bets.md) | done ✅ |
| 30 | [Team race and tug of war](plan/30-team-race.md) | done ✅ |
| 31 | [Boss fight](plan/31-boss-fight.md) | done ✅ |
| 32 | [Bingo](plan/32-bingo.md) | done ✅ |
| 33 | [Tutorials for students and instructors](plan/33-tutorials.md) | done ✅ |
| 34 | [Images in quizzes](plan/34-quiz-images.md) | done ✅ |
| 35 | [Assignments: text and file submissions, rating, sending back, groups and peer review](plan/35-assignments.md) | done ✅ |
| 36 | [Automatic Python and SQL checks on assignment submissions](plan/35-assignments.md#step-36--automatic-checks) | done ✅ |
| 37 | [Assignment storage: estimates, download all, delete files](plan/37-assignment-storage.md) | done ✅ |
| 38 | [Multi-language quizzes: players choose their language](plan/38-multilingual-quizzes.md) | done ✅ |
| 39 | [Public live sessions: join from a link with an alias, no account](plan/39-public-live-sessions.md) | done ✅ |
| 40 | [Warmup authoring: drafts, preview, data and solutions for imported notebooks](plan/40-warmup-authoring.md) | done ✅ |
| 41 | [Deleting library content, with a full cleanup](plan/41-deleting-content.md) | done ✅ |
| 42 | [Publishing without write access: fork, access on request, zip](plan/42-publishing-without-write-access.md) | done ✅ |

Dependencies: steps 9–11 need only 1–6; step 12 grows with every content type; 28–32 build on 27 (29 also works without it); 36 builds on 35. Since step 33 every change keeps the tutorials up to date (rule in CLAUDE.md).

## Smaller changes since step 41 (December 2026)

- Two review rounds of fixes (groups, bingo cards, extra time, guest upgrade, peer anonymity, retakes; server clock for live timers, team counts, leaving, report limit).
- Sets and topics sorted alphabetically in filters and editors.
- New library quizzes, packs and warmups (also copied and imported ones) start hidden.
- Instructors' library lists: a "Who sees it" filter (public, hidden, each batch) and, for a batch, a checklist of what it doesn't see yet, shared in one go.
- Reviews as their own instructor navigation entry (Batches, Live, Reviews, Reports, Publishing).
- Answered problem reports can be deleted.
- Quiz questions can be hidden from students (`.hidden`; instructors still see them).
- Images for the Tableau practice quizzes (content pull requests).
- Live quizzes: students' pages reconnect to Firestore when they come back after 5 s or more hidden (a stalled stream had left some students on the previous question until they reloaded), and show a **Reload** hint under the question.

## Needed from you

For automatic access on request (step 42): the repository secret `COLLABORATOR_TOKEN` ([setup](plan/42-publishing-without-write-access.md#setup-once-by-the-owner)). Otherwise nothing (Firebase project, GitHub OAuth app and Anonymous sign-in are set up; checklist in [step 3](plan/03-accounts-batches.md#manual-setup-checklist-once-by-you)).

## Known limits

- The repository is public, so hidden content, hidden questions and answer files can be read there (and the answer files on the site) by anyone who looks. Hiding and keeping answers out of the quiz file only stop casual peeking.
- Self-paced and timed scores are computed in the student's browser. Instructors' views re-score timed and live answers from the stored responses with the answer key, so those scores can't be faked, but a student can still look answers up.
- A timed quiz's window is enforced with server time, but its time limit counts from the start time the student's browser reports, so a student who fakes that time gets longer (never past the close). The timer and the automatic submission also follow the device clock; the rules allow 2 minutes' grace.
- Live quiz countdowns and the host's automatic close follow the device clocks; the rules close answers at server time, so a device whose clock is off may show a few seconds too many or too few.
- Firebase Spark limits: 50,000 document reads and 20,000 writes per day, 1 GiB stored. The data model keeps per-student summaries and batches writes so a class of 30 stays far below them; see [architecture.md](architecture.md#quotas).
- MySQL-only features (stored procedures and functions such as the museum dump's `dayname_to_integer`, `DELIMITER`, user variables, `INTERVAL` arithmetic, a few date functions) don't run on SQLite; the editor warns before running them. Dividing two integers gives an integer in SQLite (`5/2` is 2), unlike MySQL; multiply by `1.0` first.
- Fetching data from URLs in Python works only where the server allows cross-origin requests.
- Voice, video and chat are peer to peer: every browser connects to every other, so a class of about 30 is the practical limit, video is limited to the host plus 6 participants, and each camera goes to everyone (about 150–250 kbit/s per receiver); a shared screen goes from the host to every participant (at most 10 fps), so a big class needs a good upload on the host's side. Networks that block peer-to-peer connections (some company and school networks) break chat, voice and video unless a TURN server is configured (`VITE_TURN_URLS`); the panel explains it. Signalling depends on public Nostr relays (several at once) unless self-hosted relays are configured (`VITE_SIGNALING_URLS`). Names in chat come from each student's browser, so a student could show a different name; the host's controls are verified.
- Offline use (step 16) covers the shell, Today and every flashcard pack; other pages work offline only once opened with the current version, signing in needs a connection the first time, and Safari may clear stored data of a site not installed to the home screen after weeks without use.
- GitHub Pages serves no Git LFS files and the repo should stay well under 1 GB, so individual datasets should stay below ~50 MB.

## Ideas not yet scheduled

- Streak days and XP for students' own quizzes and packs (kept in the browser today, so they don't count).
- Assignments: checks students can run before handing in (like the warmups' checks), a rating suggestion from peer reviews, and reminders before a due date (needs a server for email or push).
- Sets for flashcard packs and material (quizzes and warmups have them), and translations for content types other than quizzes.
- Glossary of terms, linked from cards and quizzes, and downloadable cheat sheets per topic.
- Links from topics to matching DataScienceEscapeRooms rooms and the exam-prep apps.
- Answer keys in Firestore, readable only after submission, for content that must not be public.
- Voice and video: a TURN server for restrictive networks (the app reads `VITE_TURN_*`; it needs a provider, see [step 25](plan/25-av-upgrades.md#as-built)), and for classes well past ~30 Trystero's `scale()` plugin (data only) or a media server (SFU).
