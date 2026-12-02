# Step 17 — Guest mode

Goal: students who don't want to give an email take part in a batch under an alias, with the batch password. Their practice stays in their browser; Firebase keeps only what a batch activity needs (the alias, live answers, submitted timed quizzes).

## Decisions

| Topic | Decision |
|---|---|
| Identity | Firebase Anonymous Auth (no email, no password); the session lives in the browser. Guest doc `batches/{id}/guests/{uid}`: alias, code, joinedAt. It is what the rules check for reads |
| Opt-in | "Allow guests" switch per batch (`allowGuests`), off by default; the rules reject guest joins when it is off |
| Alias | 1–30 characters, unique among the batch's guests (index doc `batches/{id}/aliases/{lowercased alias}`, written in the same batch; the rules require it). Not checked against students' display names (guests can't read the member list); the guest marking tells them apart |
| Scope | Whole public library plus the batch's shared, timed and live items; progress, streaks, XP, flashcard reviews and attempts are kept in the browser only. No problem reports, no profile, no joining further batches |
| Live quizzes | Guests answer: participant doc (alias, `guest: true`) and responses as for students; they appear on the leaderboard with their alias |
| Timed quizzes | Guests submit; the attempt is stored under the anonymous uid, tagged with the alias, and shows in the instructor's results |
| Marking | Wherever instructors see a guest (dashboard, results, live host view, leaderboard, A/V participants) the name is italic with a "guest" tag |
| Dashboard | Guests are listed everywhere, marked. Progress cells read "not shared" (except timed and live results); never in the inactive list; CSV exports have a `guest` column |
| Retention | Guest access ends when the batch is archived (the rules check `archived == false`). Instructors can delete a batch's guest data (guest docs, aliases, their attempts) from the batch page; a guest's "Leave batch" deletes their own guest doc and alias |
| Safety net | The join form warns that progress lives only in this browser and is lost when browser data is cleared or on another device |
| Upgrade | Turning a guest into an account (link the anonymous user, upload local progress) is [step 18](18-guest-upgrade.md) |

## Scope

- Sign-in page: "Join as guest" with batch password and alias; signs in anonymously, then writes guest doc and alias index in one transaction. Failure (wrong code, guests not allowed, alias taken) signs the anonymous user out again.
- Session: a `guest` state (uid, alias, batch) next to `signedIn`; routes behind sign-in accept guests; account-only pages (profile, my reports, joining batches) are hidden or redirect.
- Local progress backend behind `useItemProgress`, `useActiveTime`, `useCachedDetails`, the summary and the game model (`ph.guest.*` keys, zod on load), so section code stays unchanged.
- Rules: an `isGuest(batchId)` helper; batch, assignments, results summary and live pointer readable by guests; live participant/response writes and timed attempts allowed for guests of the batch. Every existing `signedIn()` use audited so anonymous users can't create profiles, summaries, progress, reports or members.
- Instructor UI: "Allow guests" switch, guest list with remove, "Delete guest data", guest marking (shared `PersonName` component in `src/ui/`).
- Privacy page: what is stored for guests and when it is deleted.

## As built

- **Join**: `/account/guest` (linked from the sign-in page) with batch password, alias and the warning that practice stays in this browser. `joinAsGuest` (`src/data/guests.ts`) signs in anonymously, reads the join code, checks the alias index, then writes guest document and alias in one batch; any failure deletes the anonymous user again. Errors: unknown or expired password, guests not allowed (or archived), alias taken, invalid alias, Anonymous provider not enabled.
- **Session**: `session.guest` (alias, batchId, `ended`) on a signed-in session with role student; `watchGuest` listens to the guest document and the one batch (shared `listenToBatches` with students). No profile, roster sync, reports or role probe. The browser keeps `ph.guest.<uid>`; an anonymous user without it is signed out.
- **Local practice**: `progress.ts` routes guests' summary, item details and badges to `guestProgress.ts` (same shape as the summary document, update logic unit-tested); `attempts.ts` keeps self-paced attempts in the browser (`local-…` ids) and merges them with the guest's timed and live attempts.
- **Guest UI**: account menu shows the alias with a "Guest" tag and the batch, no profile, and "Leave guest access" instead of signing out (deletes live documents, attempts, guest document, alias, this browser's guest data and the anonymous user). Report buttons are hidden; `/account/profile` redirects. A banner offers to leave once access has ended.
- **Instructors**: "Allow guests" on the batch's manage page, guests in the member list (marked, removable), "Delete N guests' data" (guest documents, aliases and their timed attempts; live answers stay in the sessions' results). `PersonName` marks guests in the members list, overview, student and item pages, timed and live results, host and presenter views and leaderboards (`LeaderboardEntry.guest`). Overview rows of guests read "not shared"; guests are left out of batch totals, weak topics and the inactive list; CSV exports have a guest column. Not in voice, video and chat: names there come from each browser unverified, so a "guest" mark could be faked either way.
- **Rules**: `isAnonymous()`, `hasAccount()`, `isAccountSelf()`, `isGuest(batchId)` (guest document exists, batch not archived), `inBatch()`; tested in `tests/rules/guests.rules.test.ts`. The emulator seed allows guests in DS-2026-09.

Covered by `tests/e2e/guests.spec.ts` (desktop and phone), `tests/rules/guests.rules.test.ts`, `src/data/guestProgress.test.ts` and `src/data/guestModel.test.ts`.

## Manual setup

- Firebase console → Authentication → Sign-in method: enable **Anonymous**, before deploying this step.

## Acceptance

- With guests allowed, a guest joins with alias and password, sees the batch's hidden items, answers a live quiz (marked on the host view and leaderboard), submits a timed quiz (marked in the results), and their practice progress survives a reload but never reaches Firestore.
- With guests not allowed, or with a taken alias, joining fails with a clear message.
- Rules tests cover every guest read and write, and that anonymous users can't write profiles, progress, summaries, reports or memberships.
