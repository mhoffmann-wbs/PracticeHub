# Step 11 — Warmups: Python

Goal: notebook-like Python exercises in the browser with pandas, scikit-learn and plots, importable from Jupyter/Colab notebooks.

## Reference: the example Python warmup

Fixture `tests/fixtures/warmups/python-kmeans.ipynb` (a Colab notebook, 29 cells):

- a first code cell that loads data: `pd.read_csv` from a Google Sheets CSV export URL (`docs.google.com/spreadsheets/d/<id>/export?format=csv&gid=<gid>`), `index_col="student"`, dropping a column;
- then per exercise: a Markdown cell `####Exercise N: <task>` (note: no space after the hashes), a code cell `# Your code here`, a Markdown cell `#####Hint:` and a Markdown cell with the hint (text, links to scikit-learn docs, fenced code with blanks `______`);
- bonus exercises as `#### Bonus: ...` and `#### Bonus Bonus: ...`;
- topics: scaling, KMeans, inertia, silhouette score, a loop over k, seaborn `relplot` line plots;
- no solutions in the notebook.

## Format

Same as SQL warmups ([step 10](10-warmups-sql.md)) with `language: python` and:

```yaml
packages: [pandas, scikit-learn, seaborn]   # loaded before the first run
dataset: food-preferences                    # optional; files available under /data/
```

- `### Setup` holds the data-loading code (run automatically, shown read-only and collapsible).
- Tasks marked `{.bonus}` are optional and don't count towards 100 %.
- `check=` per task: `none` (default for Python), `output` (printed output equals the solution's), `variable:<name>` (value of a variable compared with tolerance: numbers, lists, pandas Series/DataFrames via `assert_frame_equal` options), `assert` (an author-written `### Check` block of Python asserts run after the student's code, with friendly messages). Expected values from `variable` checks are computed at build time like SQL (`npm run warmups:expect`, Pyodide under Node), so tasks with randomness need a fixed `random_state` in the setup or a tolerance.

## Runner and UI

- Pyodide worker ported from the escape rooms, loaded from the jsDelivr CDN with a progress indicator ("Loading Python… scikit-learn…"); packages cached by the browser after the first load.
- Notebook-like namespace: tasks run in one shared namespace in order; "Run all above" and "Restart" buttons; a task that depends on earlier ones offers to run them first.
- Output: stdout/stderr, the last expression's value (DataFrames as HTML tables, capped), matplotlib/seaborn figures captured as PNG after each run.
- URL reads: `pyodide-http` patched so `pd.read_csv(url)` works where the server sends CORS headers. The importer and dataset editor offer "snapshot this URL into the repo" so warmups don't depend on external sheets.
- Run timeout (default 30 s, configurable per warmup) with Stop (terminates and restarts the worker).

## Importer

- `.ipynb` (Jupyter or Colab): Markdown cells with headings matching `Exercise`, `Task`, `Aufgabe`, `Bonus` start tasks; following cells titled `Hint` become hints; `# Your code here` cells become starters; code cells before the first task become the setup; Colab metadata is ignored. Optionally a second notebook with solutions, matched by task order. Missing space after `#` in headings is tolerated.
- `.py` files with `# %%` cells (Jupytext) as a second input format.

## Seed content

- The KMeans warmup from the fixture, with reference solutions written for the five exercises and both bonuses. Its data: download the Google Sheet once (sheet id and gid are in the fixture's first cell), replace the `student` index with `student_01`, `student_02`, ... (shuffled so the order doesn't reveal names), drop any other identifying columns (the original already drops `favorite_color`), and commit it as dataset `food-preferences`. The setup cell then reads `/data/food-preferences.csv` instead of the sheet. Check the snapshot for free-text cells that could identify someone before committing.

## Acceptance

- The fixture notebook imports into a warmup with setup, 5 tasks + 2 bonus tasks and hints.
- In the browser, the KMeans warmup runs end to end with plots; a `variable` check passes for a correct solution and explains a wrong one.
- First load time with scikit-learn is shown and acceptable on a typical laptop (measure and record in this file).
