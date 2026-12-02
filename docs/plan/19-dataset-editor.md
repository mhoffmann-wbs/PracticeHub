# Step 19 — Dataset editor

Goal: instructors add and change warmup datasets in the app, without a local checkout: upload a MySQL dump, CSV files or a spreadsheet, see what the students will get, and publish it as a pull request.

## Scope

- A datasets page for instructors (`/warmups/datasets`): every dataset with its kind, files and the warmups that use it; "New dataset"; edit and delete (delete only when no warmup uses it).
- The editor (`/warmups/datasets/new`, `/warmups/datasets/:id/edit`): title, folder id (new datasets), description and source; the data as
  - a MySQL dump (`.sql`): converted and built in the SQL worker exactly as the site build does, showing tables, columns, types and row counts, statements that fail and stored routines left out;
  - data files (`.csv`, `.tsv`, `.json`, `.txt`) for Python's `/data/`, with a preview of the first rows;
  - CSV/TSV files or an Excel workbook (`.xlsx`, one CSV per sheet) turned into SQL tables: a generated MySQL dump (column types inferred: integer, decimal or text; empty cells are NULL), so SQL warmups can use them.
- Editing keeps the data on `main` unless new data is uploaded (the old files are then deleted in the same pull request); `dataset.yml` is loaded from GitHub and checked for conflicts like other editors.
- Before publishing: the folder is checked with the content build's own `parseDatasets`; dumps must build without errors; files above 50 MB are refused (20 MB warns); the instructor confirms the data holds no personal data. Switching a dataset that SQL warmups use to data files is refused.

## As built

- **Formats** (Node-safe, `src/content/`): `serializeDatasetFile` writes `dataset.yml` in the repo's style (flow list for `files`, no folded lines; the repo's files round-trip byte for byte). `src/content/importers/tables.ts` turns rows into a MySQL dump (`tablesToMySqlDump`: table and column names from the file and header, backtick-quoted, `INSERT` batches of 500 rows) that `convertMySqlDump` and the site build read like any other.
- **Checking a dump**: `inspectDump` in `sqlCore.ts` (also used by the tests) converts and builds it and describes the result; the SQL worker runs it for the editor (`sqlRunner.inspect`), so a 14 MB dump doesn't block the page. Nothing is kept in the worker.
- **Usage**: warmup catalog entries carry their `dataset`, so the list knows which warmups use a dataset without loading them.
- **Pages**: `DatasetsPage.tsx` and `DatasetEditor.tsx` in `src/sections/warmups/`; the warmups page links to the datasets for instructors. Publishing goes through `PublishDialog` (data files as UTF-8 blobs).

Covered by `scripts/datasets.test.ts` (the repo's `dataset.yml` files round-trip, generated and broken dumps through `inspectDump`), `src/content/importers/tables.test.ts`, `src/sections/warmups/datasetFiles.test.ts` (uploads, Excel sheets, folder changes) and `tests/e2e/datasets.spec.ts`.

## Acceptance

- An instructor uploads two CSV files as SQL tables, sees the tables with their row counts, and publishes a pull request with `dataset.yml` and the generated dump; `npm run content:check` accepts the folder.
- An instructor changes an existing dataset's description; the pull request changes only `dataset.yml`.
- A dump with an error, a missing title or a clashing folder id can't be published.
