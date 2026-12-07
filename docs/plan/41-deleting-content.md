# Step 41 — Deleting library content, with a full cleanup

Goal: instructors can delete a quiz, flashcard pack, warmup or material page from the app. Like every change it goes through a pull request; once merged, nothing about the item is left behind: no files, no assignments or results pointing at it, no reports, no live sessions, no student progress or attempts, and no browser copies. Its id is never reused, so nothing old can attach to a new item.

## Scope

- **Delete** on every library item's page (instructors), next to Edit: a dialog says what goes with it and opens a pull request.
- The pull request removes every file of the item (the source file, a quiz's `quizzes/images/<id>/`, a pack's whole folder), an original quiz's translations (they can't exist without it), and on request a warmup's dataset when no other warmup uses it. It appends the items to `content/deleted.yml`.
- The build lists deleted keys in the catalog (`catalog.deleted`) and refuses a new item whose key is listed there; the editors' validation does the same.
- Once merged, each browser cleans up once per deleted item (see below). An old link to a deleted item says it was deleted instead of "not found".
- Not in scope: XP, streaks and badges earned with the item stay (they were earned); sets in `sets.yml` stay (like topics, they are vocabulary).

## Why a list of deleted items

Removing the files alone would leave Firestore full of references, and the app can't tell "deleted" from "not in my (older, cached) catalog": cleaning up on "missing from the catalog" could wipe progress of an item a stale catalog doesn't know yet. `content/deleted.yml` makes the deletion explicit and merged: only keys listed there are cleaned up, and only after the pull request is merged and deployed. It also protects ids: progress, reports and attempts are keyed by id, and the cleanup would remove a reused id's new data.

## As built

- **Format** (`src/content/deleted.ts`, Node-safe): a YAML list of `{ key, title, deleted }` (content key, title at the time, YYYY-MM-DD), with a header comment; `parseDeleted` (keys unique, valid format; a file with only comments is empty), `deletedYamlAppend` (appends to the file as it is). `buildContent` reads it, adds `deleted` (sorted keys) to the catalog and its version hash, and reports `id "…" belonged to a deleted item` for an item with a listed key; `validateContentFiles` checks `catalog.deleted` too.
- **Pull request** (`src/publish/deletion.ts`): `planDeletion(catalog, entry)` (the item plus, for an original, its translations; the warmup's dataset if no other entry uses it) and `deletionChanges(github, plan, …)`, which reads the item's folders from main with `listFilesDeep` (new in `github.ts`, the contents API recursively), checks the source file is still there (`AlreadyDeletedError` otherwise), and returns the deletions plus the new `deleted.yml`. UI: `DeleteItemButton` (light; lazily loads `DeleteItemDialog`), on the quiz, pack, warmup and material pages inside `InstructorOnly`. The dialog is `PublishDialog` with the new `heading`, `intro`, `danger` and `describeError` props; after publishing it removes the items' editor drafts in this browser.
- **Cleanup** (`src/app/useContentCleanup.ts` in the shell → `src/data/contentCleanup.ts`, loaded on demand): when the catalog lists deleted keys that `ph.contentCleanup.<uid>` doesn't record as done (`contentCleanupModel.ts`, pure), the browser runs
  - for instructors, the **class** part: every batch's assignments of the items with their published `results/summary` (one collection-group read of all assignments, so no new index), reports on them, the instructor's own live sessions of them (`deleteLiveSession`, with every subcollection; each host deletes theirs), then the timed and live attempts at them that the rules let instructors delete;
  - for everyone signed in, the **own** part: browser copies (`ph.progressCache.<uid>.<key>`, `ph.guestItem.<uid>.<key>`, `ph.attempt.<key>`, `ph.warmupCode.<key>`, `ph.cardSelection.<key>`), progress (`forgetProgress` in `progress.ts`: the progress documents and summary lines in one batch, or a guest's or visitor's browser summary), attempts (`forgetMyAttempts` in `attempts.ts`: a guest's browser attempts, and the user's Firestore attempts at the items).

  A part that fails (e.g. a student's timed attempt whose assignment no instructor has cleaned up yet) isn't recorded and runs again on the next start. Each part runs once per browser and deleted item, so the reads are small and one-off.
- **Rules**: a student may delete their own timed attempt once its assignment is gone (as before, also together with leaving the batch); instructors may delete timed attempts whose assignment is gone and live attempts whose session is gone. Tests in `tests/rules/assignments.rules.test.ts`.

Covered by `src/content/build.test.ts` (catalog, reuse, format, appending), `src/publish/deletion.test.ts` (plans and file lists), `src/publish/github.test.ts` (`listFilesDeep`), `src/data/contentCleanupModel.test.ts` (what's pending, browser keys, a guest's summary), the rules tests, and `tests/e2e/publishing.spec.ts` (deleting a quiz with its image; an original with its translation).

## Limits

- A student who never opens the app again keeps their progress lines and self-paced attempts of the item in Firestore (the rules let only them delete those). Nothing shows them: dashboards and lists go by the catalog, and deleting the account removes them.
- Live sessions of another instructor wait until that instructor opens the app.
- Deleting a dataset with a warmup doesn't check assignments' automatic checks (stored in Firestore) that may use it; the dialog asks to check.

## Acceptance

- Delete a quiz with an image and a translation: the pull request removes both quiz files and the image, and lists both keys in `content/deleted.yml`; `npm run content:check` passes on the result.
- After merging: the quiz's assignments, results, reports and the host's live sessions are gone once an instructor opens the app; a student's progress and attempts once they open it; an old link says the quiz was deleted.
- A new quiz with the deleted id fails the content check and the editor's validation.
