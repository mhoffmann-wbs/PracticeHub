# Architecture

Cross-cutting design for PracticeHub. The build order is in [PLAN.md](PLAN.md); each step file refines the parts it builds. Keep this file in step with the code once code exists.

## Overview

```
GitHub repo ──(GitHub Actions: validate, build content, build app, deploy rules)──► GitHub Pages (static app + content JSON + datasets)
   ▲                                                                                     │
   │ pull requests (GitHub REST API, instructor's GitHub token)                          │
   └──────────────────────────────── browser ◄───────────────────────────────────────────┘
                                        │
                                        ▼
                         Firebase: Auth, Firestore (EU)
                  accounts · batches · progress · assignments · live sessions · reports
```

- **Content** (what students practise) lives in the repo and is versioned through pull requests.
- **State** (who did what, batches, live sessions) lives in Firestore.
- **Code execution** (Python, SQL) runs in the student's browser in Web Workers.

## Stack

Vite, TypeScript (strict), React, React Router in hash mode (GitHub Pages has no server-side routing), zod for every external input, i18next (EN/DE), lucide-react icons, markdown-it with highlight.js (core build, a few languages) for Markdown, CodeMirror 6, MiniSearch for client-side search, `ts-fsrs` for spaced repetition, sql.js and Pyodide in Web Workers, Firebase JS SDK (modular), Vitest, Playwright, Firebase Emulator Suite for local and CI tests. Styling is plain CSS (CSS modules) on design tokens with light and dark mode.

Reuse from `../DataScienceEscapeRooms` where it fits: the Pyodide and sql.js worker runners (`src/runners/`, `pythonCore.ts`, `sqlCore.ts`), the answer-hashing approach (`rooms/answers.ts`), the i18n key-parity test, the deploy workflow, and the Trystero transport and A/V code (`src/net/`, `src/av/`, ported to `src/live/` in step 15). Copy and adapt rather than share a package; the projects evolve separately.

## Repository layout (target)

```
content/
  site.yml                 # site title, default language, course list
  courses.yml              # course tags: id, name (EN/DE), colour
  topics.yml               # topic tags: id, name (EN/DE), courses they belong to
  instructors.yml          # instructor allowlist: email, GitHub login
  quizzes/<id>.md
  flashcards/<packId>/pack.md + <subtopicId>.md
  warmups/<id>/warmup.md (+ expected.json, starter files)
  datasets/<datasetId>/dataset.yml + data files (.sqlite, .csv, .parquet)
  materials/<id>.md
scripts/                   # Node side: content CLI and Vite plugin, later importers, mysql2sqlite, rules generation
src/
  app/                     # shell, routing, layout, section registry
  sections/<name>/         # one folder per section: quizzes, flashcards, warmups, materials, live, dashboard, today
  content/                 # Node-safe: content types, parsers, zod schemas, the content build
  catalog/                 # browser: catalog loading and cache, search, catalog lists and filters
  data/                    # the only place that imports Firebase: auth, batches, progress, live, reports
  live/net/, live/av/      # peer-to-peer voice, video and chat (the only place that imports Trystero), microphone and camera
  pwa/                     # service worker (sw.ts, built to sw.js), its registration, install and offline UI
  publish/                 # GitHub API: branches, commits, pull requests
  runners/                 # Pyodide and sql.js workers
  ui/                      # shared components (buttons, dialogs, Markdown view, charts, code editor)
  i18n/locales/{en,de}.json
firestore.rules            # generated from scripts/rules/firestore.rules.tmpl + content/instructors.yml
firestore.indexes.json
tests/fixtures/            # importer fixtures (the original example inputs)
tests/e2e/                 # Playwright against the emulators
docs/
```

## Section registry

Every top-level area (Quizzes, Flashcards, Warmups, Material, Live, Dashboard, Today) is a section module that registers itself: route(s), navigation entry (icon, label key, order, which roles see it), content type(s) it owns, its progress percentage function, and optional dashboard columns and "Today" contributions. The shell renders navigation and routes from the registry. Adding a new section means adding a folder and one registry line; the layout doesn't change.

Built in step 1: `src/app/section.ts` (the `Section` interface with `id`, `path`, `routes`, `nav`, `contentTypes`; later steps add the hooks above when they need them: `banner` in step 8, `SectionContentType.dashboard` in step 12, `today` in step 13, `nav.badge` in step 14), `src/app/sections.ts` (the list), `src/app/routes.tsx` (routes from the list, nested under the `Shell` layout, plus a not-found route), and `SectionsContext` (the visible navigation entries, e.g. for the home page's section cards, and how each content type is shown: icon, name, link). Section pages load lazily (`lazy` routes), so heavy code such as the Markdown renderer only downloads when a page needs it; the root route shows `PageLoading` meanwhile. Dev-only sections (the component gallery) are added only when `import.meta.env.DEV`, so they stay out of production bundles. Sections without navigation (search, topic pages) use the same mechanism.

## Content pipeline

1. Authors write Markdown files in `content/` by hand or through the in-app editors (which open a PR with the same files).
2. `buildContent()` (`src/content/build.ts`, pure and Node-safe) parses every file with its content type (`src/content/types/`, one `ContentTypeDef` per type owning a folder), validates it with zod (strict objects, so misspelt fields are errors), checks tags against `courses.yml`/`topics.yml` and ids for uniqueness, and returns issues as `file:line: message`. Items with errors are left out. The Vite plugin (`scripts/vitePluginContent.ts`) serves the result from memory under `<base>content/` in dev (rebuilt on every change in `content/`, errors in Vite's overlay) and emits it as build assets; any content error fails the build. Nothing is written to `public/`. Outputs:
   - `catalog.json`: every item's key, type, title, tags, language, visibility, counts and a search excerpt. Hidden items are included with `visibility: "hidden"`; the app lists them only where an assignment shares them.
   - `<type>/<id>.json`: the item for the player, **with answers replaced by salted hashes** (see [Answers](#answers-and-hashing)).
   - `<type>/<id>.key.json`: plain answers, explanations and reference solutions (content types return it as `extra.key` from their build), fetched only to check answers, for instructors, or for revisiting.
   - Datasets as gzipped SQLite files, `datasets/<id>.sqlite.gz`, built from the MySQL dumps in `content/datasets/`, or as `datasets/<id>.zip` of a dataset's data files (see [Code runners](#code-runners)).
3. `npm run content:check` (`scripts/content.ts`) runs the same build without output; CI fails on any error. A unit test (`scripts/content.test.ts`) also builds the committed content.

**In the browser** (`src/catalog/`): the catalog store starts from the copy saved in `ph.catalog` (instant start, works offline) and replaces it when the fetched catalog has a new `version`; item JSON is fetched with `?v=<version>`. The catalog is fetched once per page load; when a page asks for an item it doesn't list (published since), `useFreshEntry` fetches it again first (`catalogStore.refresh()`, at most every 15 s). Schemas the app needs live apart from the YAML parsing (`schema.ts`, `vocabSchema.ts`, `types/<type>Item.ts`), so the parser isn't bundled. Search is MiniSearch over title, description, course and topic names (both languages) and the excerpt, with prefix and light fuzzy matching. List filters (type, course, topic, language) live in the URL. What a user may see comes from `src/catalog/access.ts`: public items for everyone, hidden items only where an assignment shares them with one of the student's batches, everything for instructors (marked "Hidden"). Lists use `visibleEntries(catalog, useContentAccess())`; item pages go through `CatalogItem`, which shows "Not shared with you" for a hidden item without an assignment.

**Stable ids.** Every item has an `id` in its front matter, and every question, card and task has a short id (`{#q-3f9a}`). Progress, attempts and live responses are keyed by these ids, so edits keep history. `npm run content:ids` fills in missing ids; the editors do it automatically; the validator rejects duplicates. Deleting a question orphans its old progress (ignored in percentages). Changing the meaning of a question should get a new id.

**Content keys.** An item is addressed as `<type>:<id>`, e.g. `quiz:uml-basics`, `cards:pandas`, `warmup:sql-museum-2`, `material:links`.

**Common front matter** (each type adds its own fields):

```yaml
id: uml-basics               # kebab-case, unique per type, never changed
title: Unsupervised ML basics
courses: [data-science]      # from content/courses.yml
topics: [uml, kmeans]        # from content/topics.yml
lang: en                     # en | de
visibility: public           # public | hidden
authors: [mhoffmann-wbs]     # GitHub logins, filled in by the editors
description: Optional one-liner for cards and search.
```

## Flashcards

- **Format and build.** A pack is a folder (`content/flashcards/<id>/`: `pack.md` plus one file per subtopic). The `cards` content type (`src/content/types/cards.ts`) groups the files by folder and parses them with `src/content/cards/parse.ts`; `serialize.ts` is its inverse and writes the canonical format, so the editor's pull requests contain only the files that changed. The build writes the whole pack as `cards/<id>.json` (`CardsItem`); there is nothing to hide, so no key file. Publishing validates all of a pack's files together (`validateContentFiles`).
- **Importers** (`src/content/importers/cards.ts`, Node-safe): prep-app JSON (code cards get the code as a fenced block on the front and what it prints or raises on the back; subtopics and groups are named from the app's `blueprint.ts`, read as text by `importers/blueprint.ts`, never run), single-page HTML apps (the `GROUPS`/`DECKS`/`CARDS` array literals are cut out by bracket matching and parsed as JSON, never executed), CSV/TSV, and pack zips (fflate). GitHub folder links are listed with GitHub's contents API (public repositories; 60 requests an hour per network without signing in) and the files downloaded from raw.githubusercontent.com (`src/sections/flashcards/importFiles.ts`). They produce a `Pack` draft, hidden by default; card ids come from the original ids or a hash of the front, so importing again gives the same ids. Packs loaded from a link keep it in `importedFrom` (pack.md); the editor's Source panel imports it again and compares card by card (`src/content/cards/sync.ts`: new, changed, only-in-the-pack cards and renamed subtopics), and pulls the chosen changes into the draft, which is then published or saved as usual.
- **Scheduling** (`src/sections/flashcards/srs.ts`): FSRS through `ts-fsrs`. Each card's state is stored compactly (`due`, stability, difficulty, reps, lapses, state, last and first review, the "known" flag from browsing, and `u`, the time of the last change). The study queue is due cards, then new cards up to the pack's daily limit (`newPerDay`, counted from first reviews today), then learning cards due within 20 minutes. A card is learned once its stability exceeds 21 days; pack progress is learned / total.
- **Where review state lives.** Library packs: `details` of `progress/{uid}/items/cards:<id>` (one entry per card, written through the progress queue, so at most every 30 s), read once with `useItemDetails`, plus a copy in `ph.progressCache.<uid>.<key>` (`useCachedDetails`) written at every rating, so a reload or going offline loses nothing; the newer copy of each card (by `u`) wins. Students' own packs and their states stay in the browser (`ph.myPacks`, `ph.cardStates.<id>`), like own quizzes. Which subtopics are ticked is remembered per pack (`ph.cardSelection.<key>`).

## Answers

- The quiz module (`src/content/quiz/`: model, parse, serialize, split, scoring, ids; Node-safe) splits a quiz into `QuizItem` (no correct options, accepted answers, numbers, rank order or explanations; rank items sorted by id so their order gives nothing away) and `QuizKey`. The build writes them as `quiz/<id>.json` and `quiz/<id>.key.json`.
- The player loads the key when the student checks a question or submits; scoring (`scoring.ts`) runs in the browser. Text answers compare case-, space- and final-punctuation-insensitively; numbers within the tolerance; `scoring=partial` gives partial points for multi and rank.
- The key file is a public URL: a convenience boundary, not security (see Known limits in [PLAN.md](PLAN.md)). Hashing was planned and dropped: the review shows the plain answers, so the app needs them anyway.
- Option ids are a hash of the option text (reordering keeps them); question ids are random (`q-xxxx`) and written into the file once.

## Firebase data model

Firestore (EU location). Times are server timestamps. `uid` is the Firebase Auth user id.

| Path | Contents | Who can read / write |
|---|---|---|
| `meta/instructorProbe` | never exists | `get` only for instructors: the app's role check (see Authentication) |
| `users/{uid}` | displayName, email, locale, hideFromLeaderboards, createdAt | owner create (own email, server time) / update (not email, createdAt) / delete; instructors read |
| `users/{uid}/batches/{batchId}` | joinedAt: the student's own list of batches, mirroring the member document | owner create (only together with the member document) / delete; instructors read/delete |
| `batches/{batchId}` | name, course, startDate?, endDate?, instructorEmails[] (informational), archived, createdAt, createdBy | members and instructors read; instructors create/update; never deleted (archived instead) |
| `batches/{batchId}/members/{uid}` | uid, displayName, code, joinedAt | created by the student with a valid, unexpired code of this batch while it isn't archived; instructors list/delete; the student deletes (leaves) |
| `joinCodes/{code}` | batchId, expiresAt, createdBy, createdAt; id = the normalised batch password | `get` by anyone signed in who knows the code (no `list`); instructors write |
| `progress/{uid}/items/{contentKey}` | contentKey, type, openedAt, lastActiveAt, completedAt (null until done), percent, score?, maxScore?, timeSpentSec, details (per question/card/task) | owner create/update/delete (openedAt fixed, dates = server time, time only grows, by ≤ 1 h per write); instructors read |
| `summaries/{uid}` | one document per student: `items` map contentKey → {type, percent, completed, score?, maxScore?, timeSpentSec, lastActiveAt}, lastActiveAt, totalTimeSec, batches (ids, ≤ 20) and name (the student's batches and display name, kept up to date by their session, so dashboards query summaries by batch); `game` (streak days, best streak, XP, today's XP per item, quiz answers per topic, live sessions, earned badges; see [Today, streaks, XP and badges](#today-streaks-xp-and-badges)); cards entries also carry `nextDueAt` | owner r/w (total time only grows; `lastActiveAt` is the server time, or unchanged when only badges are saved); instructors read and list |
| `attempts/{attemptId}` | uid, contentKey, title, mode (`self`, `timed` or `live`), batchId and assignmentId (timed only), sessionId, livePoints and rank (live only), startedAt, submittedAt (= server time), answers (question id → option id(s) / text / number), results (question id → answered, scorable, correct, points, maxPoints), points, maxPoints, percent (null for surveys), answered, answerable | owner create once (no updates); timed ones only as described below; live ones by the session's host for each participant, id `live_<sessionId>_<uid>`, once the session is final; owner deletes (timed ones only together with the batch membership); owner queries with `where('uid', '==', uid)`; instructors read |
| `batches/{batchId}/assignments/{assignmentId}` | contentKey, kind (`share` or `timed`), dueAt (share, optional), createdBy, createdAt; timed also opensAt, closesAt, durationMin (null = until the close), releaseResults (`immediately`, `afterClose`, `manual`), released, singleAttempt | batch members read; instructors write (content and kind fixed once created) and list all with a collection-group query |
| `batches/{batchId}/assignments/{assignmentId}/results/summary` | students, questions (question id → answered, correct, option counts or the most frequent typed answers), updatedAt | instructors write ("Publish results"); batch members read |
| `batches/{batchId}/live/current` | sessionId, contentKey, title, createdAt: the live session the batch is invited to ("Live now") | members and instructors read; instructors write and delete |
| `liveSessions/{sessionId}` | contentKey, title, batchIds[] (≤ 10), hostUid, createdAt, settings (resultsMode `each`/`end`, leaderboard, speedPoints, timePerQuestion, qna, reactions), questionIds (fixed at the start), phase (`lobby`, `open`, `closed`, `revealed`, `final`, `ended`), questionIndex, questionId, questionOpenedAt (= server time when opened), questionTimeSec (null for info slides), endedAt, avSecret (the peer-to-peer room's secret, fixed at the start; missing in old sessions), avHosts (≤ 10 Trystero user ids of the host's browsers, empty at the start) | instructors create as host; participants and instructors read; only the host updates (fixed fields and avSecret stay) |
| `liveSessions/{sessionId}/participants/{uid}` | uid, displayName, anonymous (hidden from leaderboards), batchId, joinedAt | members of one of the session's batches create their own until it ends; owner and instructors read; owner deletes |
| `liveSessions/{sessionId}/responses/{questionId}_{uid}` | uid, questionId, answer, answeredAt (= request.time) | participants create once, only for the open question and before `questionOpenedAt + questionTimeSec` (server time); owner and instructors read; owner deletes |
| `liveSessions/{sessionId}/results/{questionId}` | stats (as for timed quizzes, plus average rank positions), key (the right answer), participants, leaderboard (top 10 or null) | host writes; participants and instructors read |
| `liveSessions/{sessionId}/scores/{uid}` | points and correct per question, total, rank | host writes; owner and instructors read; owner deletes |
| `liveSessions/{sessionId}/reactions/{uid}` | emoji, at: one document per student, rewritten at most every 3 s | participants write their own while reactions are on; host reads |
| `liveSessions/{sessionId}/qna/{id}` | text, authorUid (moderation only), votes, voters, answered, hidden | participants ask and upvote once; host marks answered or hides; students list only unhidden ones (and their own) |
| `reports/{reportId}` | contentKey, itemId (question, card or task), excerpt, category, message, version (catalog), uid, displayName, createdAt, status (open, fixed, wontfix), reply, updatedAt | signed-in users create open reports, only together with their counter; the reporter and instructors read; instructors change status and reply; the reporter (account deletion) and instructors delete |
| `users/{uid}/limits/reports` | windowStart, count, last (report id) | the student only; moves by one with every new report (at most 10 per 24 hours from `windowStart`) |

Students never read other students' documents; aggregated live results reach them only through `results/` documents the host writes.

**Instructors read all student data**, not only their batches'. Firestore rules can't look up "does this student share a batch with this instructor" without a second, synchronised index, and instructors are a short allowlist of staff, so the rules grant them read access to every profile, membership and (later) progress document; the app shows each instructor the batches they open. Batch membership is stored twice (`batches/{b}/members/{uid}` for instructors, `users/{uid}/batches/{b}` for the student's own list) and always written and deleted together in one batch write; the rules only allow the mirror when the member document exists after the write.

### Security rules

`scripts/rules/firestore.rules.tmpl` is the hand-written source; `npm run rules:build` (`scripts/rules.ts`) injects the GitHub ids from `content/instructors.yml` into `isInstructor()` (`request.auth.token.firebase.identities['github.com'].hasAny([...])`, i.e. the GitHub account linked to the user's Firebase account) and writes `firestore.rules`, which is committed; CI fails when it is out of date (`rules:check`). `npm run instructors:add -- <login>` looks up a GitHub login's id and adds it. The allowlist holds no emails, so nothing personal beyond public GitHub accounts is in the repo. For the emulators, `rules:build --test` writes `firestore.test.rules` (git-ignored) with the test instructors instead. Rules are tested with `@firebase/rules-unit-testing` against the emulator (`tests/rules/`, `npm run test:rules`). Everything not explicitly allowed is denied; documents are strict (`keys().hasOnly`), timestamps are `request.time`. The deploy workflow deploys the rules before the site, with a service-account secret, so adding an instructor is a PR to `instructors.yml`.

Key rules: batch membership is created only when `get(/joinCodes/$(code)).data.batchId == batchId` and the code hasn't expired; live responses only while `request.time < questionClosesAt` and with `answeredAt == request.time` (honest speed points); timed attempts only from members of the assignment's batch, for its quiz, between `opensAt` and `closesAt` plus 2 minutes' grace (server time), within `durationMin` of the attempt's `startedAt`, and with the fixed id `<assignmentId>_<uid>` when `singleAttempt` (a second submission would be an update, which is never allowed).

### Assignments and timed quizzes

- Instructors share an item from its page ("Share with batch…", `ItemSharing`) or from the batch page ("Assigned content"); both use `AssignDialog`, which writes one assignment per batch. `share` makes a hidden item visible to the batch and lists it under "Assigned to you" (Home, Quizzes, Material) with its due date; `timed` (quizzes only) adds the window and the release setting.
- Students' assignments come with the session (`sessionFirebase.ts`): one listener per batch on its assignments, started only for memberships the server has confirmed (a listener started while joining would be refused). `src/data/assignmentModel.ts` (no Firebase) has the plain types and the rules for status, deadline, release and which assignment counts when an item arrives from several batches.
- While a timed assignment is upcoming or open, the quiz page shows it instead of self-paced practice (`TimedQuiz`): a countdown, then a timer; answers are checked only at the end; at the deadline (the close, or `durationMin` after the start) the attempt is submitted as it is, also when the student returns after the time ran out. Scores and reviews (attempt page, history) show only once `resultsReleased`.
- The instructor's results page (`/batches/<id>/assignments/<id>`) re-scores every student's latest attempt from the stored answers with the answer key (`src/content/quiz/results.ts`), marks scores that differ from what the browser saved, and shows the answer distribution per question. "Publish results" writes that distribution to `results/summary` (students can't read each other's attempts) and releases `manual` results; students then see it under each question of their review.

### Live quizzes

- An instructor starts a session from a quiz page ("Start live session", quizzes whose `modes` include `live`): one batch write creates the session in the lobby and a pointer `batches/{b}/live/current` per invited batch. Students' sessions listen to these pointers (one more listener per batch in `sessionFirebase.ts`), and the `live` section's `banner` (a new `Section` hook, light, no Firebase) shows "Live now" on every page. Pointers older than 12 hours are ignored.
- Opening the session page joins automatically: the participant document is what the rules check from then on (one `exists()` instead of checking membership of every batch). Listeners on the session start only once the server has confirmed it.
- The host's browser drives everything (`HostFrame`, shared by the presenter view `/live/<id>/present` and the controls `/live/<id>/host`): "Next" follows `nextAction` (`liveModel.ts`): open → close → reveal (or straight on with results at the end) → … → final → end. At the deadline every host window closes the question in a transaction. Scoring (`src/content/quiz/live.ts`, `sections/live/hostScoring.ts`) happens when the host **leaves** a closed question, so answers the server accepted just before the close have arrived; it writes `results/{q}` and every participant's `scores/{uid}` in one batch. Speed points use `answeredAt − questionOpenedAt`, both server times.
- At the final results the host writes each participant's `attempts` entry (mode `live`, scored like a quiz from their responses, plus live points and rank); "End" writes them again (refused when they exist, in case the host reloaded) and removes the pointers. The attempt page shows the group's results from `results/`. The instructor's results page re-scores everyone from the stored responses and exports CSV.
- Students find their own live data for export and deletion with a collection-group query on `participants` (`uid`, index in `firestore.indexes.json`), then the session's responses, questions, score and reaction.

### Voice, video and chat

Peer to peer over WebRTC with Trystero, ported from the escape rooms ([step 15](plan/15-live-av-chat.md#as-built) has the details and the reasons):

- **Transport.** Everything goes through the `Transport`/`NetRoom`/`Channel` contract (`src/live/net/transport.ts`); only `trysteroTransport.ts` imports Trystero (ESLint), and `memoryTransport.ts` (`MemoryHub`) stands in for it in unit tests. Data from peers is `unknown` until parsed (`protocol.ts`); peers are untrusted. Channels are created synchronously right after joining (Trystero drops messages for channels that don't exist yet). Signalling uses Trystero's public Nostr relays, or self-hosted ones from `VITE_SIGNALING_URLS` (the e2e tests start one: `scripts/signalingRelay.ts`); `VITE_TURN_*` adds a TURN server. The strategy loads lazily, so Trystero is only downloaded on live pages.
- **Room.** One room per session: id `<sessionId>-<avSecret>`, password `avSecret` (from the session document, which only participants and instructors read). `LiveRoom` bundles `Presence` (each peer says its name in a hello, answered once), `Chat`, `Media` and the host's control channel. Trust comes from Trystero's verified `userId` (one per browser, `ph.liveIdentity`): a peer is "Instructor" and may mute everyone only if its user id is in the session's `avHosts`, which the host's controls page registers (`registerAvHost`).
- **Media.** Each browser sends its stream to every peer whose A/V state says it joined voice and plays what it receives; a peer that leaves voice keeps receiving what it had (re-adding the same stream isn't reliable), and a camera or device change sends a new stream without leaving. A stream that a linked peer claims to send but that doesn't arrive in 15 s is reported as blocked. Students join muted; video for the host plus 6 participants.
- **UI.** `LiveAv` (`src/sections/live/av/`) wraps the host's controls page and the student page: a side panel (above the page on narrow screens) with voice controls, camera tiles, chat and people. It owns `LocalMedia` (`src/live/av/`, preferences in `ph.av`). When the session ends, everyone leaves the room and the devices are released; the chat stays readable and the host can download it as CSV. Nothing of it reaches Firestore except `avSecret` and `avHosts`.

### Quotas

Spark plan: 50k reads, 20k writes, 20k deletes per day. Rules of thumb that keep a class of ~30 far below them:

- Progress writes are debounced (at most one write per item per 30 s, plus on leaving the page) and update `items/{contentKey}` and `summaries/{uid}` in one batch.
- Dashboards read `summaries/` (one document per student), not every item document: the batch overview is one query (`summaries` where `batches` contains the batch) plus a member count (one read), about 31 reads for a class of 30. Drill-downs (a student, an item, weak topics by question) read item documents and attempts only when opened.
- Students listen to one assignments collection per batch they're in; the published results are read only on the attempt page.
- Flashcard review state is one document per pack, not per card.
- Reports: each signed-in user listens to their own 30 most recently changed reports (`uid` + `updatedAt`, index in `firestore.indexes.json`); instructors listen to the open ones (the navigation badge and the inbox). The answered tab reads the last 100.
- Live sessions: students listen to the session document, their own responses and score, and `results/` once results are visible; the host listens to `responses/` of the current question, `participants/` and `scores/`. A class of 30 and 15 questions costs about 450 response writes and 500 host writes. Reactions are one document per student, rate-limited by the rules. Voice, video and chat cost one write per host browser per session (`avHosts`).
- The service shows a quiet banner when Firestore reports quota errors, and practice still works locally (writes retry later via Firestore's offline persistence).

## Authentication

- Students and instructors: Firebase email/password with email verification. Display name at sign-up.
- Instructors additionally link their GitHub account in the profile (`linkWithPopup(GithubAuthProvider)`, step 3). Its numeric id makes them instructors (see Security rules). For publishing (step 6) the link is renewed with scope `public_repo` (or `repo` for a private repository); that OAuth token is kept in memory (and `sessionStorage`) only, never in Firestore. Instructors need write access to the repository so the app can push branches.
- Role: the app reads `meta/instructorProbe`, which only `isInstructor()` may read: success means instructor, `permission-denied` means student (offline, the last known role from `ph.role.<uid>`). So the role always matches what the rules enforce, and instructor emails aren't shipped in the app. After linking or unlinking GitHub (and after verifying the email), the user's ID token is refreshed so the rules see the change at once.
- Signed out, only routes with `handle: PUBLIC_ROUTE` (sign-in, sign-up, reset, privacy) are open; every other route shows the sign-in page at its own URL, so signing in reveals the requested page. Without Firebase configuration (`VITE_FIREBASE_*` unset) the app runs in content-only mode: no accounts, everything open.
- Loading: `src/data/session.ts` and `config.ts` are light and part of the initial bundle; the Firebase SDK (~200 KB gzipped) is loaded with a dynamic import when the session starts (`sessionFirebase.ts`), and the shell's account actions go through `actions.ts`, which loads `auth.ts` on demand. Pages may import `src/data/*` directly because they are lazy chunks.
- Account deletion removes the member documents, mirrors and profile in one batch write, then the Auth user, with the session's listeners paused so the profile isn't recreated meanwhile. `exportMyData` and `deleteMyAccount` in `src/data/account.ts` must grow with every new collection that holds student data.

## Publishing (content → pull request)

`src/publish/` wraps the GitHub REST API: read `main`'s head, create blobs for every changed file (UTF-8 text now; base64 for binary datasets later), create a tree and one commit, create branch `content/<hint>-<yyyymmdd-hhmm>`, open a PR with a generated title and body (what changed, files, who). Editing starts from the file on `main` (with its blob sha); before publishing, the dialog checks the sha again and shows both versions if someone changed the file meanwhile. Before that, the editor validates the file with the content type's own build (`validate.ts`), so a PR the app opens passes `content:check`. The PR's CI run validates again and comments the result. The repository comes from `VITE_GITHUB_REPO` (set by the deploy workflow), the API base from `VITE_GITHUB_API`.

## Code runners

Ported from the escape rooms: one Web Worker per engine, loaded lazily on first use, with a run timeout and a "Stop" that terminates and restarts the worker.

- **SQL** (step 10): sql.js (SQLite 3.54, which already has `concat`, `if`, window functions, CTEs, backtick identifiers and `LIMIT x, y`) in `src/runners/sql.worker.ts`; `src/runners/index.ts` is the only place that creates workers. `sqlCore.ts` (also run by Node tests) opens a fresh copy of the dataset for every run, rewrites students' MySQL habits first (`src/content/sql/mysql.ts`: `CREATE TABLE … AS (…)`, `SHOW TABLES`, `DESCRIBE t`, `USE`, double-quoted strings) and registers shims for what SQLite lacks (`YEAR`, `MONTH`, `DAY`, `DAYNAME`, `MONTHNAME`, `DATEDIFF`, `DATE_FORMAT`, `NOW`, `CURDATE`, `LEFT`, `RIGHT`, `LOCATE`, `GREATEST`, `LEAST`, `TRUNCATE`, `LPAD`, `RPAD`, `LCASE`, `UCASE`, `CHAR_LENGTH`, `STDDEV`/`VARIANCE` and their variants, ...). Errors get a short hint (MySQL-only function, unknown table or column, syntax). Results are compared with the reference solution in the worker (`src/content/sql/compare.ts`: order-insensitive unless `result-ordered`, numeric tolerance with pairing across rounding boundaries, columns by position or name), showing a few missing and extra rows. Timeout 15 s, then the worker is replaced.
- **Datasets**: `content/datasets/<id>/` holds `dataset.yml` and a MySQL dump, the source of truth, or text data files (`files:`, CSV and the like), which are zipped with fflate (fixed dates, so the zip is reproducible) to `datasets/<id>.zip` and unpacked into Pyodide's `/data/` by the Python worker (`DatasetRef.kind`: `sqlite` or `files`). `src/content/datasets.ts` lists them in the catalog (`catalog.datasets`, version = hash of the files) for warmups and the editors; `scripts/datasets.ts` converts each dump when the site is built (Vite plugin, `content:check`, tests): `convertMySqlDump` (tables without MySQL-only options, `KEY` lines as indexes, views from versioned comments, strings with backslash escapes; stored routines are left out with a warning), built with sql.js, `VACUUM`ed and gzipped to `datasets/<id>.sqlite.gz`. The browser downloads it once with a progress bar and keeps it in the Cache Storage (`ph-datasets`) by version; data that is already unzipped (servers that send `Content-Encoding: gzip`) is used as is.
- **Python** (step 11): Pyodide (npm `pyodide`, pinned) in `src/runners/python.worker.ts`; the runtime and packages load from the jsDelivr CDN for exactly that version, so nothing is vendored into the site and browsers cache them across visits. `pythonCore.ts` (also run by Node tests through `scripts/python.ts`, with packages cached in `node_modules/.cache/pyodide/`) loads a warmup's packages (Pyodide's lockfile first, others from PyPI with micropip; the worker reports each package for the loading indicator), patches `pyodide-http` in for URL reads and installs a small Python harness: one notebook namespace per warmup (setup first, then tasks in order; "Restart" makes a fresh one), runs like a notebook cell (the last expression's value is returned, DataFrames as tables, others as `repr`), stdout and stderr interleaved and capped, tracebacks starting at the student's code (`<task 2>`), `input()` raising, matplotlib on Agg with figures returned as PNG after each run. Checks: `variable` and `output` compare with a reference namespace where the setup and the solutions up to the task run (kept and extended while the student moves forward; random states saved and restored around it), `assert` runs the author's asserts on a copy of the student's namespace. The comparison (numbers with tolerance, lists/arrays/Series/DataFrames via `numpy` and `pandas.testing`) returns a reason the UI translates. Timeout 30 s (or the warmup's `timeout`), and "Stop" terminates the worker; the next run starts Python again (from the browser cache) and the page asks to run the tasks above again.

## Warmups

- One Markdown file per warmup (`content/warmups/<id>.md`): front matter with `language`, `dataset`, `series`, `order`, `timeout` and `packages`; an intro with an optional `### Setup`; one `##` heading per task with `### Hint`, `### Starter`, `### Setup`, `### Solution`, `### Alternative solution` and `### Check` (Python asserts, in the key file) sections and `check=`, `tolerance=`, `columns=` and `.bonus` attributes (checks per language in `LANGUAGE_CHECKS`). `src/content/warmups/` parses and serializes (they round-trip); the build writes the warmup without solutions (`warmup/<id>.json`) and the solutions (`warmup/<id>.key.json`).
- "Check" runs the student's query and the reference solution in the worker and compares the results; there are no stored expected results (one task returns ~4,500 rows). `scripts/warmups.test.ts` runs every solution in `content/` on its real dataset and checks that alternatives agree; for Python, `verifyPythonSolutions` runs the solutions in order as a student would and checks each with its own task's check (the editor's "Check solutions" uses the same function in the browser).
- Bonus tasks don't count towards the warmup's percentage or completion.
- Progress: per task solved, attempts and whether the solution was viewed, in the progress details through `useCachedDetails` (a browser copy at every change, as for flashcards); the code is saved in the browser at every change (`ph.warmupCode.<key>`).
- The importers turn the course's SQL scripts (`src/content/importers/sqlWarmups.ts`, tasks and the same with solutions) into a series, and Jupyter/Colab notebooks or Jupytext scripts (`notebook.ts`) into a Python warmup; for a setup that reads a URL, the import page downloads a snapshot into a new files dataset that goes into the same pull request (after the instructor confirms it holds no personal data). The editor shows the tasks as Markdown with live validation and runs every solution before publishing.

## Instructor dashboard

- `/batches/<id>` (overview), `/batches/<id>/topics` (weak topics), `/batches/<id>/manage` (passwords, members, assignments), `/batches/<id>/students/<uid>`, `/batches/<id>/items/<contentKey>`. Separate routes rather than tabs, so each view reads only what it shows.
- **Roster without extra reads.** Each student's session (`sessionFirebase.ts`, `rosterSync`) writes their confirmed batch ids and display name into `summaries/{uid}` whenever they differ (one summary read per sign-in, a write only on joining, leaving, removal or renaming). `useBatchStudents` (`src/data/dashboard.ts`) queries the summaries by batch and compares with `getCountFromServer` on the members: when the numbers differ (someone hasn't opened the app since joining, or claims a batch they left) it reads the members and goes by them. The rules let students write any batch ids into their own summary: a false claim costs the dashboard reads but shows nobody. Loads are one-shot with a "Refresh" (live listeners would bill every change), and the overview shows how many documents it read.
- **Numbers** (`src/sections/batches/dashboard/model.ts`, no Firebase, unit-tested with a hand-computed fixture): completion per student and item (not started = 0), score percentages, time and last activity (the newest item, not the summary's `lastActiveAt`, which roster syncs also touch), a period filter by item activity, sorting, inactive students. Weak topics: completion over students × items tagged with the topic; correctness from item scores, or, once "Use question-level results" loaded the batch's attempts, from each student's latest attempt per quiz, question by question (a question's own `topics` override the quiz's). Weakest first.
- **Per content type**: `SectionContentType.dashboard` lazily loads a `ContentDashboard` (`src/app/dashboard.ts`): `StudentItem` (a line on the student page: quiz attempts and scores, cards learned/due, warmup tasks solved, checks and solutions viewed) and `ItemInsights` (the item page: quiz results re-scored with the key and the answer distribution per question; hardest cards by lapses; warmup tasks with the most failed checks and viewed solutions); `attempts: true` makes the item page load the students' attempts.
- **Charts** are tables: completion and correctness cells use one hue (`--accent` mixed into `--surface` in five steps), with the number always printed in ink and a legend with the ranges, so they work in both themes and with screen readers.
- **CSV** (`src/lib/csv.ts`, `CsvExport` in `src/ui/`): UTF-8 with BOM, CRLF, comma or semicolon (with decimal commas, for German Excel; the default follows the UI language, the choice is remembered in `ph.csvSeparator`), formula injection guarded. Exports: the overview, weak topics, quiz results (item page and timed assignments) and live sessions.
- The emulator seed adds a class of 30 (`DS-2026-11`, no accounts) with summaries, item documents, details and quiz attempts scored by the app's own scoring, for the dashboard and its e2e test.

## Today, streaks, XP and badges

- **Today** (`src/sections/home/`, the home page for signed-in users): each section contributes items through `Section.today`, a lazily loaded `TodayPart` (`src/app/today.ts`) whose `useItems(ctx)` returns items for the groups Due, Flashcards due today, Continue, New for you and Suggested practice (or undefined while loading). The context holds the catalog entries the student may see, their summary, assignments, batch courses, when they first saw each entry and assignment (`ph.today.firstSeen.<uid>`), the time and `t`. Home itself contributes Due (open and upcoming timed quizzes, shares with a due date), New for you (entries first seen in the last 7 days in the student's courses, and shares) and Suggested (unfinished items for the two weakest topics from the student's own answers); quizzes, warmups and material contribute Continue (started, not done; quizzes also an attempt under way in this browser); flashcards the cards due today per pack, read from the packs' details only for packs whose summary `nextDueAt` is due by tonight, and "Study all due" (`/flashcards/due`, one study session over every due card). An item shows only in the first group that lists it. Live sessions keep their banner above every page.
- **Game state** (`src/data/gameModel.ts`, no Firebase, unit-tested with fake dates): practice actions report a `game` change with their progress (`ProgressChange.game`: XP, practice, quiz answers per topic, live sessions); completing an item for the first time adds its XP by itself. `writeProgress` applies it to the loaded summary (it waits for it, so an early write can't reset a streak) and merges the result into `summaries/{uid}.game` in the same batch: XP with `increment`, the days list (local days, at most 400) and best streak whole, today's XP per item (the daily cap; older entries are deleted). Days are the student's local days; the streak allows one missed day per Monday–Sunday week (a "freeze").
- **XP**: 2 per answered question (+3 when right, at submission), 1 per card rating, 10 per warmup task solved, 20 per item completed, 2 per live answer; at most 150 per item and day. Starting an answer, running a warmup check and rating a card count as practice days without completing anything; merely opening an item doesn't.
- **Badges** come from `content/badges.yml` (in the catalog, rules from a fixed set: completed, live, streak, series, topic, xp). Whoever shows them (Today, profile) evaluates the rules and stores newly met ones in `game.badges` (a merge write that leaves `lastActiveAt` alone), so they stay earned when content changes.
- All of it is computed in the browser and not cheat-proof (the profile says so). Students can hide streaks, XP and badges (`ph.gamification`, per device). Instructors see streaks (overview column, student page) and last activity, never XP.

## Reports

- A flag button ("Report a problem", `src/sections/reports/ReportButton.tsx`) sits under every quiz question once it's answered (player, review, attempt page, revealed live questions; the quiz pages set the content key through the `ReportTarget` context), under a flashcard once it's flipped (study and browse), and under every warmup task. It shows only for content in the catalog (not the student's own quizzes and packs) and only when signed in. The dialog asks for a category (wrong answer, unclear, typo, broken code or dataset, other) and an optional message (required for "other").
- `createReport` (`src/data/reports.ts`) writes the report and the reporter's counter in one transaction; the rules accept a report only when the counter names it, and move the counter only for a report that is new in the same write, so 10 reports per rolling 24 hours can't be bypassed. The report keeps the question's text (`excerpt`) and the catalog version, so the inbox reads well after edits and can say "content changed since".
- **Inbox** (`/reports`, instructors): open reports (or the last 100 answered), grouped by content item, newest first; status and an optional reply per report. "Open in editor" goes to the item's editor with `?item=<id>&reports=<ids>` (every open report on that question): the quiz and pack editors highlight and focus the item (`useRevealItem`), the warmup editor selects the task's heading in the Markdown (`selectInSource`), and `PublishDialog` names the reports in the pull request. The navigation entry counts open reports (`Section.nav.badge`, from `session.openReports`).
- **Your reports** (`/reports/mine`): the reporter's reports with status and reply, from the session (`session.reports`). Answers since the last visit (`ph.reports.seenAt.<uid>`) are counted on the account menu.

## Installable app and offline use

The site is a PWA ([step 16](plan/16-pwa.md)):

- **Manifest and icons** in `public/` (`manifest.webmanifest`, `icons/`, rendered from the favicon by `node scripts/icons.ts`); relative `start_url` and `scope`, so the base path doesn't matter.
- **Service worker** `src/pwa/sw.ts`, type-checked with WebWorker types (`tsconfig.sw.json`) and built to `sw.js` at the site root by `scripts/vitePluginPwa.ts`, which writes the build id and the precache list into it and fails the build if `sw.js` would import anything (a classic worker script can't; so `sw.ts` and `swRoutes.ts` must stay out of the app). Precached per build: `index.html`, the public files, and the chunks of the modules in `PRECACHE_MODULES` (shell, catalog, data layer, UI, Today parts, home, account, flashcards) with their static imports and CSS, about 1.9 MB. Other built assets are cached when first used (cache first: their names change with their content). Content JSON is network first with the last copy as fallback (one per file, whatever the `?v=`); datasets and other origins (Firebase, GitHub, CDNs) are never cached. Page loads fall back to the cached `index.html`. Matching ignores `Vary` (some servers send `Vary: Origin`, which would miss the `crossorigin` script requests). Caches are `ph-precache-<build>`, `ph-assets-<build>` and `ph-content`; activation deletes other `ph-` caches.
- **Page side** `src/pwa/pwa.ts` (shell code, no Firebase): registers the worker in production builds only; a new version waits until the user presses "Reload" on the update banner (`PwaBanners` above every page, also the offline banner); checks for updates hourly; keeps the install prompt for the profile's "App" card (`AppCard`, with instructions for iOS). Once the worker controls the page it fetches the catalog and every flashcard pack (once per catalog version), so all packs work offline, not only opened ones. Offline, ratings go to the progress cache and Firestore's offline queue and are written when the connection is back.
- End-to-end tests block service workers (`serviceWorkers: 'block'` in `playwright.config.ts`, since requests from a worker skip Playwright's interception); `tests/e2e/pwa.spec.ts` allows it.

## Storage in the browser

Every `localStorage`/IndexedDB key starts with `ph.`, and stored data is zod-validated on load (corrupt data counts as missing). Used for: student-made quizzes, editor drafts, UI preferences, cached catalog, when the user last looked at their reports, microphone and camera choices (`ph.av`) and the browser's peer-to-peer identity key (`ph.liveIdentity`, given to Trystero instead of its own IndexedDB store). Progress itself goes to Firestore (with Firestore's own offline cache).

## Rules that apply everywhere

- Only `src/data/` imports `firebase/*`; only `src/live/net/` imports Trystero; only `src/pwa/` registers the service worker; only `src/publish/` talks to the GitHub API; only `src/runners/` creates workers. Enforced with ESLint `no-restricted-imports`.
- Everything from outside (content JSON, Firestore documents, imported files, URL-shared quizzes, worker messages) is `unknown` until parsed with zod.
- Every user-facing string comes from `src/i18n/locales/{en,de}.json`; a test checks both have the same keys.
- Assets load through Vite imports or `import.meta.env.BASE_URL`, never absolute `/` paths; hash routing only.
- Node-run modules (content parsers, schemas, hashing, mysql2sqlite, rules builder) stay free of browser and Vite-only APIs, so scripts and tests can import them.
