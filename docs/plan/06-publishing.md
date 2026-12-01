# Step 6 — Publishing: GitHub sign-in, pull requests, editors

Goal: instructors create, import and edit content in the app, and publishing opens a pull request. Later content types (flashcards, warmups, datasets) reuse this.

## Manual setup checklist (once, by you)

The GitHub OAuth app and Firebase's GitHub provider were already set up in step 3, and instructors already link their GitHub account there.

1. Give every instructor write access to the repository (collaborator or team).

## As built

- `src/publish/` (the only code that calls the GitHub API): `github.ts` (REST client with injected `fetch`: one commit per publish through the Git Data API, branch `content/<hint>-<yyyymmdd-hhmm>`, pull request; reading files from `main` with their blob sha; write-permission check; the user's content PRs), `session.ts` (`usePublisher`: token via `requestGitHubToken` in `src/data/auth.ts` — `reauthenticateWithPopup` on the linked GitHub account with scope `public_repo` — kept in memory and `sessionStorage` `ph.github` only), `PublishDialog.tsx` (connect, title and note, conflict check, PR link), `validate.ts` (runs the content type's own build on the edited file with the catalog's vocabulary plus new topics; id clashes), `summary.ts` (PR description: questions added/changed/removed), `useDraft.ts` (unpublished edits in `ph.drafts`), `editorParts.tsx` (connect card, new-topic form, loading a file from `main`).
- Quiz editor targets: own quiz (browser), new library quiz (`/quizzes/repo/new`, also from an own quiz via "Publish to library"), library quiz (`/quizzes/:id/edit`, loaded from `main`). Library mode adds id (fixed once published), visibility, modes, shuffling, time per question and new topics.
- Material editor (`/material/repo/new`, `/material/:id/edit`): fields, Markdown with live preview, link-card helper.
- New topics are created inline in the editors and appended to `content/topics.yml` in the same pull request (no separate tag editor).
- Publishing page (`/publishing`, instructors): create links, GitHub connection, the instructor's content PRs.
- The editors write the canonical format (`serializeQuiz`, `serializeMaterial`); for files written by them the diff of an edit is just the edited lines plus the author list (end-to-end tested). The first edit of a hand-written file may reformat it.
- Catalog entries carry their `source` path; instructors get "Edit" and "On GitHub" on quiz and material pages.
- CI: a `content-report` job comments the `content:check` result on every pull request (and updates that comment on later pushes).
- Tests: the GitHub client against a fake `fetch`; end-to-end tests intercept `api.github.com` (`tests/e2e/github.ts`) and inject the token the popup would give. The real popup and GitHub API were not exercised by tests.
- Fixed on the way: YAML values longer than 80 characters were folded over two lines in written front matter (`lineWidth: 0` now).

## Scope

### GitHub sign-in (`src/data/auth.ts`, `src/publish/`)

- The GitHub account is already linked (step 3). Publishing needs a token with scope `public_repo` (or `repo` for a private repository): obtained with `reauthenticateWithPopup` on the GitHub provider with that scope, kept in memory and `sessionStorage` only; when it's missing, publishing asks to reconnect.
- Write permission on the repository is checked before publishing (`GET /repos/{owner}/{repo}/collaborators/{login}/permission`).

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
