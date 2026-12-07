# Step 40 — Warmup authoring: drafts, preview and data for imported notebooks

Goal: instructors can work on warmups over several sittings without opening a pull request for each, see a warmup as students will before publishing it, and import notebooks whose data lives on Google Drive or in a dataset the library already has. Came out of walkthroughs of the importer (step 11) and the dataset editor (step 19).

## Scope

- **Back to the import**: "Open in the editor" from the importer opens the warmup as a draft; the editor links back to the import, which is as it was left (files, choices, which warmups were edited).
- **Preview**: "Try as a student" in the importer and the editor runs the unpublished warmup with the student views (Run, Check, hints, solutions), recording nothing.
- **Without a pull request**: new warmups are drafts in the browser, listed under "Drafts" on the warmups page (open, delete); "Save draft", "Save as drafts" (importer) and "Download" (the file, or a zip with its new dataset).
- **Data for notebooks**: each URL the setup reads gets a copy in a new dataset (downloaded, or uploaded when the server refuses, as Google Drive does) or a file of an existing dataset; the setup then reads `/data/<file>`. The new dataset goes into the editor and the pull request with the warmup.
- **Solutions later**: "Solutions from a notebook" in the editor fills in the solutions of tasks that have none, by task order.
- Importer: "Question …" headings, numbered headings ("1. …") in notebooks without Exercise/Task/Question headings, plain URL literals (`x = "https://…"`), Google Drive file links and the Colab helper that turns them into download links.

## As built

- **Drafts** (`src/publish/useDraft.ts`): `listDrafts`, `readDraft`, `saveDraft`, `removeDraft` on the existing `ph.drafts`; a change made less than a second before leaving the editor is saved on unmount. New warmups use keys `warmup:new:<id>` (`/warmups/repo/new?draft=<id>`, `&from=import` for the back link), edits of published ones `warmup:content/warmups/<id>.md` (`/warmups/<id>/edit?draft` opens the draft against the file on main). Keys and links in `src/sections/warmups/drafts.ts`; the list is `WarmupDrafts`. The old single `warmup:new` draft moves to `warmup:new:earlier`.
- **New datasets with a warmup** (`src/sections/warmups/pendingData.ts`): `PendingDataset` (id, title, source, text files); `pendingFiles` writes the folder as the dataset editor does; drafts keep it in `ph.draftData` up to 2 MB and in memory for the tab (the importer hands big copies to the editor that way; the editor says when it won't survive closing the tab). `pendingRef` gives a `DatasetRef` with a `draft-<fingerprint>` version and hands the zipped files to the runners (`provideDataset` in `src/runners/index.ts`), so previews and "Check solutions" load them from memory.
- **Preview** (`WarmupPreview.tsx`): `splitWarmup` into an item and key, progress in component state, `PreviewMode` context hides the report buttons (`TaskReport` in `TaskParts.tsx`); code is kept under `ph.warmupCode.preview:<id>` (cleared when a preview opens) so "Run all above" works.
- **Importer** (`ImportPage.tsx`): state in a module variable for the tab; a warmup opened in the editor is published from its draft (with the draft's data), and its data choices are locked. URL detection and rewriting in `src/content/importers/notebook.ts` (`findDataUrls` → `DataUrl` with the variable, `withSnapshot` drops the Drive helper once no Drive link is left, `dataFileName`, `notebookSolutions`).

Covered by `src/content/warmups/warmups.test.ts` (headings, Drive links, file names, solutions) and `tests/e2e/warmups.spec.ts` (preview, back to the import, drafts list, uploaded copy into the editor, solutions from a notebook).

## Afterwards: starting over, hiding again, the diagram

- **Start over** (`WarmupBody` in `WarmupPage.tsx`) on a started, unfinished warmup: the code goes back to the starters (`clearCode`), every solved task is saved unsolved (checks and viewed solutions stay for instructors), and the percentage goes to 0, so the warmup leaves "Continue" (as "Discard attempt" does for quizzes). A finished warmup keeps its result.
- **Show/hide**: a table's preview and a task's solution close again ("Hide preview", "Hide solution").
- **Entity-relationship diagram** of SQL datasets ("Show diagram" on SQL warmups and in the dataset editor): `describeDatabase` also reports primary keys, NOT NULL columns, unique indexes and foreign keys (SQLite keeps the dump's constraints); `erDiagram.ts` (pure, tested) takes the declared foreign keys, or, when a database declares none, guesses them from `…_id` columns (drawn dashed), and lays the tables out in columns: referred-to tables left, referring tables right, unrelated tables last. `SchemaDiagram.tsx` draws it as SVG in crow's-foot notation on the tokens, shrinking to 70 % before it scrolls, with the relationships listed below.

## Acceptance

- Import the SQL fixture, open one warmup in the editor, change its title, try it as a student and check a query, go back: the import is unchanged and the warmup marked as edited; the draft is listed on the warmups page and opens with the new title.
- Import the K-means notebook, upload a CSV for its Google Sheet, open it in the editor: the new dataset is the warmup's dataset and the setup reads `/data/data.csv`; adding a solutions notebook adds solutions.
