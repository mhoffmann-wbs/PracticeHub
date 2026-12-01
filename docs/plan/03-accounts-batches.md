# Step 3 — Accounts, batches, instructors and security rules

Goal: students sign up, join a batch with the instructor's batch password, and instructors manage batches. Everything security-relevant is enforced by Firestore rules and tested against the emulator.

## Manual setup checklist (once, by you)

1. Create a Firebase project (Spark plan) with your business Google account. Create the Firestore database in an EU location (`eur3` multi-region or `europe-west3` Frankfurt), in production mode; the location can't be changed later.
2. Authentication → Sign-in method: enable Email/Password. Authentication → Settings → Authorised domains: add `mhoffmann-wbs.github.io` (`localhost` is there by default).
3. Project settings → General → Your apps: register a web app. Copy its config into **repository variables** (GitHub → Settings → Secrets and variables → Actions → Variables): `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_APP_ID`. These values are public by design; security comes from the rules.
4. Google Cloud console → IAM → Service accounts: create one with the roles "Firebase Rules Admin" and "Cloud Datastore Index Admin", create a JSON key, and store the whole JSON as the **repository secret** `FIREBASE_SERVICE_ACCOUNT`. Delete the downloaded key file afterwards.
5. Project settings → General → Data privacy: accept the Firebase Data Processing and Security Terms (and enter WBS as the data controller if asked). For projects in the WBS Google organisation (the case here) the console says these are "managed at the organization level": WBS's Google admins handle them centrally, nothing to do per project.
6. GitHub sign-in (instructors are recognised by their linked GitHub account):
   1. Firebase console → Authentication → Sign-in method → **Add new provider** → **GitHub**. Leave the dialog open and copy the **callback URL** it shows (`https://<project>.firebaseapp.com/__/auth/handler`).
   2. GitHub → your avatar → **Settings** → **Developer settings** → **OAuth Apps** → **New OAuth App**: name `PracticeHub`, homepage `https://mhoffmann-wbs.github.io/PracticeHub/`, authorization callback URL = the URL from 6.1 → **Register application**.
   3. On the new app's page: copy the **Client ID**, click **Generate a new client secret** and copy it.
   4. Back in the Firebase dialog: paste Client ID and Client secret → enable → **Save**.
7. `content/instructors.yml` already lists your GitHub account (`mhoffmann-wbs`). Push; the deploy workflow then deploys the rules and builds the site with accounts switched on.
8. Sign up in the app (any email), then Profile → **Connect GitHub** with `mhoffmann-wbs`. The Batches entry appears in the navigation. Further instructors: `npm run instructors:add -- <github login>`, commit, push; they do the same.

Until steps 3–4 are done, deploys skip the rules and the site runs without accounts (content only), so nothing breaks in between. Until step 6 is done, accounts work but nobody can become an instructor.

## As built

Differences from the first version of this plan, all recorded in [architecture.md](../architecture.md):

- No `batchIds` field on the profile: memberships are `batches/{b}/members/{uid}` plus a mirror `users/{uid}/batches/{b}` for the student's own list, written together.
- Instructors read all student data instead of only their batches' (rules can't check shared batches without a second index); the app scopes views to the batch an instructor opens.
- Instructors are recognised by their linked GitHub account (allowlist of GitHub ids), not by email, so no emails are published in the repo. This moves the GitHub provider setup (OAuth app) from step 6 to here.
- The client learns the role from the rules (a probe document only instructors may read), so instructor emails aren't shipped in the app bundle.
- The Firebase SDK loads lazily after the first page is shown; without configuration the app runs without accounts.
- Local development needs Java (21+) on the `PATH` for the emulators; the privacy notice is Markdown per language in `src/sections/privacy/` (a draft for WBS to check).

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
