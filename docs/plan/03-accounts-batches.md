# Step 3 — Accounts, batches, instructors and security rules

Goal: students sign up, join a batch with the instructor's batch password, and instructors manage batches. Everything security-relevant is enforced by Firestore rules and tested against the emulator.

## Manual setup checklist (once, by you)

1. Create a Firebase project (Spark plan). Firestore in an EU location (`eur3` multi-region or `europe-west3` Frankfurt). Location can't be changed later.
2. Enable Authentication → Email/Password. Add the GitHub Pages domain (and `localhost`) to the authorised domains.
3. Register a web app; its config (API key, project id, ...) goes into repo variables `VITE_FIREBASE_*`. These values are public by design; security comes from the rules.
4. Create a service account with the "Firebase Rules Admin" and "Cloud Datastore Index Admin" roles; store its JSON key as the repo secret `FIREBASE_SERVICE_ACCOUNT`.
5. Project settings → Privacy: accept the Firebase Data Processing and Security Terms (and enter WBS as the data controller if asked), so the WBS agreement with Google covers this project too.
6. Add your email (and GitHub login) to `content/instructors.yml`.

## Scope

### Auth (`src/data/auth.ts`)

- Sign up (display name, email, password), sign in, sign out, password reset, email verification (sent at sign-up, reminder banner until verified; instructors must be verified for rules to recognise them).
- `useSession()` hook: user, profile, role, batches; loading and offline states.
- Routes are behind sign-in except a public landing page (what PracticeHub is, sign in / sign up) and the privacy page.
- Profile page: display name, language, "hide me from leaderboards", change password, **delete account** (deletes `users/{uid}`, `progress/{uid}/**`, `summaries/{uid}`, attempts and memberships, then the Auth user) and **download my data** (JSON).

### Batches

- Instructor "Batches" page: create a batch (name such as `DS-2026-09`, course, start and end date, co-instructors by email), generate or set a batch password (stored as `joinCodes/{code}`; codes are long enough to not be guessable, e.g. three words or 10 characters), rotate or expire it, archive a batch, list and remove members.
- Student: "Join a batch" (at sign-up or later from the profile) by entering the batch password. The client reads `joinCodes/{code}` to find the batch, then creates `batches/{batchId}/members/{uid}` and adds the batch to `users/{uid}.batchIds` in one batch write; rules verify the code. A student can be in several batches and can leave one.

### Instructors and rules

- `content/instructors.yml` (list of `{ email, github, name }`) is also bundled for the client-side role check.
- `scripts/rules/firestore.rules.tmpl` + `npm run rules:build` → `firestore.rules`; `firestore.indexes.json` for the queries used.
- Rules tests (`tests/rules/*.test.ts`, `@firebase/rules-unit-testing`) cover: students can't read other students, can't join without a valid code, can't change their `batchIds` directly, can't make themselves instructors; instructors can read only members of their batches.
- `deploy.yml` gains `npm run rules:build` and `firebase deploy --only firestore:rules,firestore:indexes`. A CI check fails if `firestore.rules` is out of date with the template and allowlist.

### Local development

- `firebase.json` with emulator config (auth, firestore). `npm run emulators` starts them with seed data (one instructor, two students, one batch). The app connects to the emulators when `VITE_USE_EMULATORS=1`.
- Playwright tests run against the emulators in CI (needs Java in the runner).

## Acceptance

- A student can sign up, verify, join a batch with its password, and appears in the instructor's member list.
- A wrong or expired password is rejected by the rules, not just the UI (rules test).
- Deleting an account removes all of the student's documents (e2e test against the emulator).
- Adding an email to `instructors.yml` and merging grants instructor rights after deploy.
