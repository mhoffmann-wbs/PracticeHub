# Step 37 — Assignment storage: estimates, download all, delete files

Goal: submitted files live in Firestore (1 GiB on the Spark plan, shared by the whole app), so instructors see what each assignment takes, can download all of an assignment's files, and can delete the files of archived assignments.

## Scope

- A storage estimate per assignment (its page) and over all assignments (the instructors' list, on request).
- "Download all files": every submission's current files in one zip, a folder per student or group.
- "Delete files…" on archived assignments (owners): every round's files; texts, ratings and feedback stay.

## As built

- **Sizes**: submissions store `storedPrev` and `storedNow` (bytes of the zipped files of earlier rounds and of this round, set by the student's browser when handing in, `nextStored`); older submissions fall back to their unzipped sizes, and the estimate says "up to". `taskStorage` (`src/data/taskModel.ts`) adds files, texts, feedback and a rough per-document overhead; files deleted with the task don't count (`filesDeleted`).
- **Deleting**: `deleteTaskFiles` (`src/data/tasks.ts`) deletes `files/r1…r<round>` of every submission in batches of 450 and sets `filesDeletedAt` on the task. A file list whose file is gone says it was deleted to free storage.
- **Estimate over all assignments**: `loadAllSubmissions` reads every submission once (one read each) when an instructor presses "Estimate storage"; the table gets a Storage column and the total its share of 1 GiB.
- **UI**: `src/sections/tasks/storage.tsx` (`StorageCard` on the assignment page, `StorageText`); "Download all files" zips in the browser without the 1 MB limit (`zipFiles(files, Infinity)`).
- **Fix**: a student sent back who hands in again without changing the files now carries them into the new round's zip (`filesRound`); before, round 2 showed the file names but had no files.
- **Rules**: `filesDeletedAt` on tasks, `storedPrev`/`storedNow` on submissions (students write them with their answer), owners delete files (as before).
- Covered by `src/data/taskModel.test.ts`, `tests/rules/tasks.rules.test.ts` and `tests/e2e/tasks.spec.ts` (round 2 keeps the file; estimate, download, archive, delete, the deleted file's notice).

## Acceptance

- The assignment page shows "About … (files: …)" and the share of 1 GiB; "Estimate storage" on the list adds up all assignments.
- "Download all files" saves `<title>.zip`.
- On an archived assignment, "Delete files…" removes the files; opening one afterwards says it was deleted; texts and ratings stay.
