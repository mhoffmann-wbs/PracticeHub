# Step 10 — Warmups: SQL

Goal: short SQL exercises that run in the browser against a dataset from the repo, optionally checked against the reference solution.

## Reference: the example SQL warmups

Fixtures `tests/fixtures/warmups/sql-museum.sql` (tasks only) and `sql-museum.solution.sql` (tasks with solutions). A MySQL script with:

- a header comment (`/* SQL Interview prep warm up exercises */`, `# NOTE: WARMUP DAYS LINE UP WITH SHORT COURSE`);
- one block per course day: `-- SQL-2 Warmup: math - CTEs, etc.:` followed by numbered task comments (`-- 1. What is the average sales price of paintings?`) and tips (`-- Tip: ...`);
- in the solution file, after each block, solution queries with comments such as `-- 1.`, `-- using a subquery (after lectures of this day)` (alternative solutions) and setup statements (`CREATE TEMPORARY TABLE ... AS (...)`) used by later queries;
- MySQL syntax: backticks, `USING(...)`, CTEs, window functions, `ROUND`, `AVG`, `HAVING` on an alias, temp tables.

The tables used (`works`, `product_prices`, `museums`, `artists`) belong to the museum/paintings database, which is not among the example files (see "Needed from you" in [PLAN.md](../PLAN.md)).

## Datasets

```
content/datasets/<datasetId>/
  dataset.yml      # title, description, licence/source, engine: sqlite | csv, files, tables (name, row count) filled by the build
  data.sqlite      # for SQL
  *.csv            # for Python or for building the SQLite file
```

- `scripts/mysql2sqlite.ts` (Node and browser): converts a MySQL dump (`CREATE TABLE` with MySQL types, `ENGINE=`, `AUTO_INCREMENT`, backticks, `INSERT` batches, `LOCK TABLES`, comments) into SQLite; reports what it dropped. CSV folders become one table per file with inferred types.
- Size: warn above 20 MB, refuse above 50 MB (see Known limits). The build gzip-compresses `.sqlite` files; the app shows download progress and caches datasets in the Cache Storage API by content hash.
- Instructors upload a dump or CSVs in the dataset editor; the PR contains the converted `.sqlite` and the original dump (for reference, optionally).

## Warmup format

`content/warmups/<id>/warmup.md`, common front matter plus:

```yaml
language: sql
dataset: museum
series: sql-short-course   # optional: groups warmups that belong together
order: 2                   # position in the series ("SQL-2")
```

Body: an intro, then one `##` heading per task:

````markdown
## Average sale price {#t-1 check=result}
What is the average sales price of paintings?

### Hint
`AVG()` over `product_prices`.

### Starter
```sql
SELECT
```

### Solution
```sql
SELECT AVG(sale_price) FROM product_prices;
```

### Alternative solution
```sql
-- using a subquery (after lectures of this day)
...
```
````

- `### Setup` (optional, per warmup or per task): SQL run before the student's code, e.g. a temp table used by several tasks.
- `check=` per task: `result` (compare result sets; default when a solution exists), `result-ordered` (row order matters), `none` (show solution only; the student marks the task done). Optional `tolerance=0.01` for numeric cells and `columns=names|positions`.
- Solutions go to the key file; the build runs every solution with the same runner code under Node (sql.js) and stores the expected result in `expected.json` next to the warmup (committed; a test fails when it is stale; `npm run warmups:expect` regenerates). Alternative solutions must produce the same result unless `check=none`.

## Runner and UI

- sql.js worker ported from the escape rooms with the MySQL function shims listed in [architecture.md](../architecture.md#code-runners); a lint pass warns about MySQL-only statements (`DELIMITER`, `CREATE PROCEDURE`, `SET @var := ...` in unsupported forms).
- Warmup page: series navigation ("SQL-2 of 4"), task list, per task a CodeMirror editor (SQL mode with table/column autocompletion from the dataset), Run (Ctrl+Enter), result table (first 200 rows, row count, execution time), error messages with a short hint for common MySQL→SQLite differences, Hint, Show solution (after a try or on demand, recorded in progress), schema browser (tables, columns, sample rows).
- Check: compares the last result set with `expected.json` (order-insensitive unless `result-ordered`, numeric tolerance, column names ignored by default) and shows what differs (row count, missing rows, extra rows).
- Progress: tasks solved / tasks, attempts per task, solution viewed.

## Importer

- `.sql` file pair (tasks, tasks + solutions) as in the fixtures: split by `-- <SERIES>-<N> Warmup:` headings into warmups, numbered task comments into tasks, solution blocks matched by number (`-- 1.`); unmatched solution text becomes the solution of the last task. The result opens in the warmup editor for review.

## Seed content

- The four "SQL-n Warmup" days from the fixtures as a series once the museum dataset is available (SQL-1 has no tasks: it becomes an info-only warmup or is skipped).

## As built

- **The dump is the source of truth.** `content/datasets/museum/atlas.sql` (the course's `atlas` database, all 8 tables and the `pivoted_data` view; 8.4 MB to download once, gzipped) is converted when the site is built. Nothing binary is committed; the conversion takes about 2.5 s. The stored function `dayname_to_integer` is left out (SQLite has no stored routines), with a build warning.
- **No `expected.json`.** "Check" runs the reference solution in the browser next to the student's query, and `scripts/warmups.test.ts` checks every solution and alternative on the real data. Expected results for tasks like SQL-3 (~4,500 rows) would have been large committed files.
- **Warmups are single files** (`content/warmups/<id>.md`), not folders; nothing else lives next to them yet.
- **Seed series** (`sql-warmups`): SQL-2 to SQL-4 from the course scripts, imported and then reviewed: each prompt says which columns to return (so results can be compared), SQL-3 has `tolerance=0.5` (rounding is up to the student), and SQL-4's temporary table is part of the solution rather than a setup students would get for free. The original approaches stay as alternative solutions. SQL-1 has no tasks and is skipped.
- **Importer**: blocks per `-- <SERIES>-<N> Warmup:`; numbered comments are tasks (a block without numbers is one task); `-- Tip:` becomes the hint; in the solutions file, code after `-- n.` belongs to task n (first statement = solution, later ones = alternatives with their comments); code before the first marker becomes the warmup's setup. Imports go through the editor or are published together with chosen courses, topics and dataset.
- **Editor**: details as a form, tasks as Markdown with live validation, "Check solutions" runs everything on the dataset; ids are added on publishing. No dataset editor yet: datasets are added in the repository (see "Ideas not yet scheduled").
- The comparison pairs numbers across rounding boundaries (241 vs 240.56 within 0.5); MySQL's integer-vs-decimal division differs in SQLite (`5/2` is 2) and is listed as a known limit.

## Acceptance

- The importer turns the fixture pair into a series of warmups with the right tasks and solutions.
- With a small test dataset, a correct solution passes, a wrong one shows the difference, and temp-table setups work.
- A MySQL dump fixture converts to SQLite with the expected tables and row counts.
