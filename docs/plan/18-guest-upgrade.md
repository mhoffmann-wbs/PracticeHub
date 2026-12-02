# Step 18 — Guest to account

Goal: a guest who decides to create an account keeps what they practised.

## Scope

- "Create an account" for guests: email and password (or GitHub), linked to the anonymous user (`linkWithCredential`), so the uid and the stored live answers and timed attempts stay theirs.
- The guest becomes a member of their batch (member doc with the alias as display name, editable later); the guest doc and alias index are removed.
- Local progress, details, flashcard reviews, attempts and game state are uploaded through the normal progress writes (batched, within the rate limits), then the `ph.guest.*` keys are cleared.
- If the email already has an account: sign in to it instead and merge local progress into it (newer change wins per item and card).

## As built

- **Entry**: "Create an account" in a guest's account menu opens `/account/upgrade` (display name prefilled with the alias, email, password, privacy consent). Email and password only; GitHub stays for instructors.
- **New account** (`createAccountFromGuest`, `src/data/guestUpgrade.ts`): `linkWithCredential` keeps the uid; the token is refreshed (its `sign_in_provider` becomes `password`, so the rules treat it as an account), the profile is written, and member document, mirror, guest document and alias change in one batch. The member rule accepts the guest document's code even after the batch password expired. Live answers and timed attempts stay theirs and are no longer shown as a guest's. Then the email verification goes out and the session restarts as an ordinary one (`restartSession`).
- **Existing account** (`moveToAccount`): linking fails with "email in use", and the page asks whether to sign in and move. The password is checked first on a second, in-memory app instance (`checkCredentials` in `firebase.ts`), so a typo doesn't end the guest access; then the guest document and alias go, the browser signs in to the account, and the batch is joined with the guest's code (if it has expired, the student is told to ask for a new one). The guest's live answers and timed attempts stay under the guest's uid (shown as a former member); the anonymous user remains in Firebase Auth without data.
- **Upload** (both): pending progress is flushed, then each item is merged with the account's (`mergeItem` in `guestProgress.ts`: higher percentage, done if either is, the newer score and due date, detail entries newest by `u`, including this browser's per-card caches; time added in writes of at most an hour, which the rules require), the game merged (`mergeGame`: XP and topics add up, days and badges join), and self-paced attempts saved as new attempts (submission time = upload time, as the rules require). Dates of the uploaded items are the upload time. Then the browser's guest keys are removed.

Covered by `tests/e2e/guests.spec.ts` (both paths, desktop and phone), the member rule in `tests/rules/guests.rules.test.ts`, and `src/data/guestProgress.test.ts`.

## Acceptance

- A guest with progress on quizzes, flashcards and warmups upgrades; the dashboard shows that progress under their name, and the earlier timed attempt is no longer marked as a guest's.
