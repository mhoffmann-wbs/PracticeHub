# Step 6 — Publishing: GitHub sign-in, pull requests, editors

Goal: instructors create, import and edit content in the app, and publishing opens a pull request. Later content types (flashcards, warmups, datasets) reuse this.

## Manual setup checklist (once, by you)

1. Register a GitHub OAuth app under the repository owner, with the callback URL Firebase shows for the GitHub provider (`https://<project>.firebaseapp.com/__/auth/handler`).
2. Firebase console → Authentication → enable GitHub with that app's client id and secret.
3. Give every instructor write access to the repository (collaborator or team).

## Scope

### GitHub sign-in (`src/data/auth.ts`, `src/publish/`)

- Instructor profile: "Connect GitHub" links the GitHub provider to their account (`linkWithPopup`, scope `public_repo`, or `repo` for a private repository). The token from the credential is kept in memory and `sessionStorage` only; when it's missing, publishing asks to reconnect (`reauthenticateWithPopup`).
- The GitHub login is checked against `instructors.yml` and against write permission on the repository (`GET /repos/{owner}/{repo}/collaborators/{login}/permission`).

### Pull request service (`src/publish/github.ts`)

- The target repository comes from `VITE_GITHUB_REPO`, set to `${{ github.repository }}` by the deploy workflow, so a repository transfer needs no code change.
- `publish({ files: [{ path, content | bytes }], deletions, title, body, branchHint })`: reads `main`, creates blobs (base64 for binary), tree, commit, branch `content/<type>-<id>-<yyyymmdd-hhmm>`, and the PR. Returns the PR URL.
- Editing existing content starts from the file at `main` (the editor loads the raw Markdown via the API, not the built JSON), so the PR diff is minimal and readable.
- Conflicts: if the file changed on `main` since the editor opened it, show both versions and let the instructor choose before publishing.
- Validation runs in the browser before publishing, with the same schemas CI uses. PR body: summary of changes (questions added/changed/removed), validation result, link to the item in the deployed app after merge.
- "My pull requests" list in the instructor area (open PRs created by the app, via the search API).

### Editors

- **Quiz editor** (from step 5) gains "Publish as PR" for instructors, plus tags, visibility and modes fields. Import from Mentimeter or from a student's shared quiz file/link feeds into the same editor.
- **Material editor**: Markdown with live preview, link-card helper (paste a URL, add title and description), drag to reorder sections.
- **Tags editor**: add topics/courses to the YAML vocabularies as a PR (so new tags arrive with the content that needs them).
- Drafts autosave to IndexedDB (`ph.drafts`).

### CI for content PRs

- `ci.yml` on PRs: `content:check`, build, and a comment on the PR with a short summary of the changed items (counts, warnings).
- Optional: deploy a PR preview as a workflow artifact; full Pages previews need a second Pages site, so this stays a later idea.

## Offline authoring

Nothing extra: write files under `content/`, run `npm run content:ids` and `npm run content:check`, commit to `main` directly. Document this in a `content/README.md` with the formats (moved from these step files once implemented).

## Acceptance

- An instructor edits the seed quiz in the app, publishes, and a PR appears with a one-file diff that passes CI; merging updates the deployed quiz.
- A non-instructor never sees publish buttons, and the GitHub API call fails cleanly if the token lacks permission.
- Unit tests for the PR service against a mocked GitHub API (msw).
