import { describe, expect, it } from 'vitest';
import tasksSql from '../../../tests/fixtures/warmups/sql-museum.sql?raw';
import solutionSql from '../../../tests/fixtures/warmups/sql-museum.solution.sql?raw';
import kmeansNotebook from '../../../tests/fixtures/warmups/python-kmeans.ipynb?raw';
import { buildContent } from '../build';
import type { SourceFile } from '../contentType';
import { dataFileName, detectPackages, findDataUrls, importNotebook, notebookSolutions, withSnapshot } from '../importers/notebook';
import { importSqlWarmups } from '../importers/sqlWarmups';
import { formatIssue } from '../issues';
import { warmupItemSchema, warmupKeySchema } from './model';
import { parseWarmup } from './parse';
import { serializeWarmup } from './serialize';

const WARMUP = `---
id: sql-2
title: SQL-2 warmup
courses: [data-analytics]
topics: [sql]
dataset: museum
series: sql-warmups
order: 2
---

Use the museum database.

### Setup

\`\`\`sql
CREATE TEMPORARY TABLE cheap AS SELECT * FROM product_prices WHERE sale_price < 100;
\`\`\`

## Average sale price {#t-1}

What is the average sales price of paintings?

### Hint

\`AVG()\` over \`product_prices\`.

### Starter

\`\`\`sql
SELECT
\`\`\`

### Solution

\`\`\`sql
SELECT AVG(sale_price) FROM product_prices;
\`\`\`

### Alternative solution

\`\`\`sql
-- with the temporary table
SELECT AVG(sale_price) FROM product_prices;
\`\`\`

## Write anything {#t-2 tolerance=0.5 columns=names}

No solution: students mark it done.
`;

const vocab: SourceFile[] = [
  { path: 'site.yml', text: 'title: PracticeHub\ndefaultLanguage: en\n' },
  { path: 'courses.yml', text: '- id: data-analytics\n  name: { en: Data Analytics, de: Data Analytics }\n' },
  { path: 'topics.yml', text: '- id: sql\n  name: { en: SQL, de: SQL }\n  courses: [data-analytics]\n' },
  { path: 'datasets/museum/dataset.yml', text: 'title: Museums\ndump: museum.sql\n' },
  { path: 'datasets/museum/museum.sql', text: 'CREATE TABLE `t` (`a` int);\n' },
];

describe('warmups', () => {
  it('parse: setup, tasks with hint, starter, solution, alternatives and check options', () => {
    const { warmup, issues } = parseWarmup(WARMUP, 'warmups/sql-2.md');
    expect(issues).toEqual([]);
    expect(warmup?.meta).toMatchObject({ language: 'sql', dataset: 'museum', series: 'sql-warmups', order: 2 });
    expect(warmup?.intro).toBe('Use the museum database.');
    expect(warmup?.setup).toBe('CREATE TEMPORARY TABLE cheap AS SELECT * FROM product_prices WHERE sale_price < 100;');
    expect(warmup?.tasks[0]).toEqual({
      id: 't-1',
      title: 'Average sale price',
      prompt: 'What is the average sales price of paintings?',
      hint: '`AVG()` over `product_prices`.',
      starter: 'SELECT',
      solution: 'SELECT AVG(sale_price) FROM product_prices;',
      alternatives: ['-- with the temporary table\nSELECT AVG(sale_price) FROM product_prices;'],
      check: 'result',
      columns: 'positions',
      bonus: false,
    });
    expect(warmup?.tasks[1]).toMatchObject({ check: 'none', tolerance: 0.5, columns: 'names', starter: '', alternatives: [] });
  });

  it('serialize round-trips, also with backticks in the code', () => {
    const { warmup } = parseWarmup(WARMUP, 'warmups/sql-2.md');
    expect(serializeWarmup(warmup!)).toBe(WARMUP);
    const tricky = { ...warmup!, tasks: [{ ...warmup!.tasks[0]!, solution: 'SELECT `name`\n-- ```\nFROM works;' }] };
    expect(parseWarmup(serializeWarmup(tricky), 'x.md').warmup).toEqual(tricky);
  });

  it('reports what is wrong', () => {
    const messages = (body: string) => parseWarmup(`---\nid: x\ntitle: X\ncourses: [data-analytics]\n---\n${body}`, 'x.md').issues.map(formatIssue);
    expect(messages('Intro only.')).toEqual(['x.md:6: a warmup needs at least one task (a "##" heading)']);
    expect(messages('## No id\n### Solution\nnot code\n### Notes\n')).toEqual([
      'x.md:6: task without an id: add {#t-…} to the heading (npm run content:ids does it)',
    ]);
    expect(messages('## T {#t-1 check=result}\n### Solution\nnot code\n### Notes\nx\n')).toEqual([
      'x.md:7: "### Solution" needs a code block (```sql … ```)',
      'x.md:9: unknown section "### Notes" (use Hint, Starter, Setup, Solution, Alternative solution or Check)',
      'x.md:6: check=result needs a "### Solution"',
    ]);
  });

  it('builds the item without solutions and the key, with the dataset', () => {
    const result = buildContent([...vocab, { path: 'warmups/sql-2.md', text: WARMUP }]);
    expect(result.issues.map(formatIssue)).toEqual([]);
    expect(result.catalog?.datasets).toEqual([{ id: 'museum', title: 'Museums', file: 'datasets/museum.sqlite.gz', version: expect.any(String), kind: 'sqlite' }]);
    expect(result.catalog?.entries).toEqual([expect.objectContaining({ key: 'warmup:sql-2', count: 2, series: 'sql-warmups', order: 2 })]);
    const item = warmupItemSchema.parse(JSON.parse(result.outputs.get('warmup/sql-2.json')!));
    expect(item.dataset?.id).toBe('museum');
    expect(item.tasks.map((t) => [t.id, t.hasSolution])).toEqual([['t-1', true], ['t-2', false]]);
    expect(result.outputs.get('warmup/sql-2.json')).not.toContain('AVG(sale_price) FROM product_prices;');
    const key = warmupKeySchema.parse(JSON.parse(result.outputs.get('warmup/sql-2.key.json')!));
    expect(key.tasks['t-1']?.alternatives).toHaveLength(1);
    const unknown = buildContent([...vocab, { path: 'warmups/x.md', text: WARMUP.replace('dataset: museum', 'dataset: zoo') }]);
    expect(unknown.issues.map(formatIssue)).toEqual(['warmups/x.md:6: unknown dataset "zoo" (content/datasets/)']);
  });

  it('joins a set from sets.yml, round-trips it and reports unknown sets', () => {
    const inSet = WARMUP.replace('series: sql-warmups', 'set: drills\nseries: sql-warmups');
    const { warmup } = parseWarmup(inSet, 'warmups/sql-2.md');
    expect(warmup?.meta.set).toBe('drills');
    expect(serializeWarmup(warmup!)).toBe(inSet);
    const sets = { path: 'sets.yml', text: '- id: drills\n  name: { en: Drills, de: Übungen }\n' };
    const result = buildContent([...vocab, sets, { path: 'warmups/sql-2.md', text: inSet }]);
    expect(result.issues.map(formatIssue)).toEqual([]);
    expect(result.catalog?.entries).toEqual([expect.objectContaining({ set: 'drills', series: 'sql-warmups', order: 2 })]);
    expect(buildContent([...vocab, { path: 'warmups/sql-2.md', text: inSet }]).issues.map(formatIssue)).toEqual(['warmups/sql-2.md:7: unknown set "drills" (add it to sets.yml)']);
  });
});

const PYTHON = `---
id: py-1
title: Python warmup
courses: [data-analytics]
topics: [sql]
language: python
dataset: grades
packages: [pandas, scikit-learn]
timeout: 60
---

Grades of a class.

### Setup

\`\`\`python
import pandas as pd
df = pd.read_csv("/data/grades.csv")
\`\`\`

## Mean grade {#t-1 check=variable:mean}

### Starter

\`\`\`python
# Your code here
\`\`\`

### Solution

\`\`\`python
mean = df.grade.mean()
\`\`\`

## Print it {#t-2 check=output tolerance=0.01}

### Solution

\`\`\`python
print(mean)
\`\`\`

## Best student {#t-3 .bonus}

### Solution

\`\`\`python
best = df.grade.idxmax()
\`\`\`

### Check

\`\`\`python
assert best == 2, "not the best"
\`\`\`

## Explore {#t-4}

Anything goes.
`;

const pythonVocab: SourceFile[] = [
  ...vocab,
  { path: 'datasets/grades/dataset.yml', text: 'title: Grades\nfiles: [grades.csv]\n' },
  { path: 'datasets/grades/grades.csv', text: 'name,grade\na,1\nb,3\n' },
];

describe('Python warmups', () => {
  it('parse: packages, timeout, variable, output and assert checks, bonus tasks; serialize round-trips', () => {
    const { warmup, issues } = parseWarmup(PYTHON, 'warmups/py-1.md');
    expect(issues).toEqual([]);
    expect(warmup?.meta).toMatchObject({ language: 'python', packages: ['pandas', 'scikit-learn'], timeout: 60 });
    expect(warmup?.tasks.map((t) => [t.id, t.check, t.variable, t.bonus, t.checkCode])).toEqual([
      ['t-1', 'variable', 'mean', false, undefined],
      ['t-2', 'output', undefined, false, undefined],
      ['t-3', 'assert', undefined, true, 'assert best == 2, "not the best"'],
      ['t-4', 'none', undefined, false, undefined],
    ]);
    expect(serializeWarmup(warmup!)).toBe(PYTHON);
  });

  it('reports checks that the language has no use for, and incomplete ones', () => {
    const messages = (attrs: string, sections = '') => parseWarmup(`---\nid: x\ntitle: X\ncourses: [data-analytics]\nlanguage: python\n---\n## T {#t-1 ${attrs}}\n${sections}`, 'x.md').issues.map((i) => i.message);
    expect(messages('check=result')).toEqual(['check must be none, output, variable:<name>, assert for python']);
    expect(messages('check=variable', '### Solution\n```python\nx = 1\n```\n')).toEqual(['check=variable needs a variable name, e.g. check=variable:scores']);
    expect(messages('check=output')).toEqual(['check=output needs a "### Solution"']);
    expect(messages('check=assert')).toEqual(['check=assert needs a "### Check" with the asserts']);
    expect(messages('check=none', '### Check\n```python\nassert True\n```\n')).toEqual(['"### Check" is only used with check=assert']);
    expect(parseWarmup(`---\nid: x\ntitle: X\ncourses: [data-analytics]\n---\n## T {#t-1 check=output}\n`, 'x.md').issues.map((i) => i.message)).toEqual(['check must be result, result-ordered, none for sql']);
  });

  it('builds with a data-file dataset; the asserts go to the key', () => {
    const result = buildContent([...pythonVocab, { path: 'warmups/py-1.md', text: PYTHON }]);
    expect(result.issues.map(formatIssue)).toEqual([]);
    expect(result.catalog?.datasets.find((d) => d.id === 'grades')).toEqual({ id: 'grades', title: 'Grades', file: 'datasets/grades.zip', version: expect.any(String), kind: 'files', files: ['grades.csv'] });
    const item = warmupItemSchema.parse(JSON.parse(result.outputs.get('warmup/py-1.json')!));
    expect(item).toMatchObject({ language: 'python', packages: ['pandas', 'scikit-learn'], timeout: 60 });
    expect(item.tasks.map((t) => [t.check, t.variable, t.bonus])).toEqual([['variable', 'mean', false], ['output', undefined, false], ['assert', undefined, true], ['none', undefined, false]]);
    expect(result.outputs.get('warmup/py-1.json')).not.toContain('not the best');
    expect(warmupKeySchema.parse(JSON.parse(result.outputs.get('warmup/py-1.key.json')!)).tasks['t-3']?.check).toBe('assert best == 2, "not the best"');
    // A database warmup can't use data files, and packages are for Python.
    const sql = PYTHON.replace('language: python\n', '').replace(/## Mean[\s\S]*/, '## T {#t-1}\n');
    expect(buildContent([...pythonVocab, { path: 'warmups/x.md', text: sql }]).issues.map(formatIssue)).toEqual([
      'warmups/x.md:6: dataset "grades" has data files, not a database: only Python warmups can use it',
      'warmups/x.md:7: packages are for Python warmups',
    ]);
  });

  it('datasets name a dump or data files that exist', () => {
    const issues = (yml: string) => buildContent([...vocab, { path: 'datasets/d/dataset.yml', text: yml }, { path: 'datasets/d/a.csv', text: 'x\n1\n' }]).issues.map(formatIssue);
    expect(issues('title: D\nfiles: [a.csv, b.csv]\n')).toEqual(['datasets/d/dataset.yml:2: b.csv not in the folder', 'datasets/d/a.csv: warning: ignored: datasets are folders with a dataset.yml']);
    expect(issues('title: D\n')).toContainEqual('datasets/d/dataset.yml: name either a MySQL dump (dump: x.sql) or data files (files: [x.csv])');
    expect(issues('title: D\nfiles: [a.xlsx]\n')[0]).toMatch(/must be the name of a \.csv, \.tsv, \.json or \.txt file/);
  });
});

describe('importing notebooks', () => {
  it('turns the Colab fixture into a warmup: setup, 5 tasks + 2 bonus tasks, hints, starters', () => {
    const { warmup, issues } = importNotebook(kmeansNotebook, undefined, 'python-kmeans.ipynb');
    expect(warmup?.meta).toMatchObject({ id: 'python-kmeans', title: 'Python kmeans', language: 'python', packages: ['pandas', 'scikit-learn', 'seaborn'] });
    expect(warmup?.setup).toMatch(/^import pandas as pd\n\nsheet_id = '1gYX/);
    expect(warmup?.tasks.map((t) => [t.title, t.bonus])).toEqual([
      ['Import a scaler and initialize it', false],
      ['Scale the food data using your scaler', false],
      ['Initialize a K-means model and fit it to the scaled data', false],
      ['Extract the labels from the fit model, add them to the original data frame, and sort it by the cluster assignments to more easily see the groupings', false],
      ['Get the inertia and silhouette score of the results', false],
      ['Write a loop to get the inertia and silhouette scores for different values of k (try a range from 2 to 7)', true],
      ['Plot the inertia and silhouette scores to decide on a number of clusters', true],
    ]);
    expect(warmup?.tasks.every((t) => t.starter === '# Your code here' && t.hint && t.check === 'none' && !t.solution)).toBe(true);
    // <br> becomes a paragraph break (Markdown here has no raw HTML).
    expect(warmup?.tasks[0]?.hint).toMatch(/documentation\n\nAt the very top/);
    expect(warmup?.tasks[1]?.hint).toBe('`scaled_data = scaler.fit_transform(data)`');
    expect(issues.map((i) => i.message)).toEqual([
      'the setup reads https://docs.google.com/spreadsheets/d/1gYXqOBLEYIr99YmKGq2nIvK3CJmoWzsvwfwR9adfo2w/export?format=csv&gid=18136796: snapshot it into a dataset, so the warmup doesn\'t depend on an outside file',
    ]);
    // A valid file once courses are set.
    expect(parseWarmup(serializeWarmup({ ...warmup!, meta: { ...warmup!.meta, courses: ['data-science'] } }), 'x.md').issues).toEqual([]);
  });

  it('matches a solutions notebook by task order; reads Jupytext scripts', () => {
    const tasks = '# %% [markdown]\n# # Pandas warmup\n# Some intro.\n\n# %%\nimport pandas as pd\n\n# %% [markdown]\n# ## Task 1: Make a frame\n\n# %%\n# Your code here\n\n# %% [markdown]\n# ### Hint\n\n# %% [markdown]\n# Use `pd.DataFrame`.\n\n# %% [markdown]\n# ## Aufgabe 2 – Zeilen zählen\n';
    const solutions = tasks.replace('# Your code here', 'df = pd.DataFrame({"a": [1]})') + '\n# %%\nlen(df)\n';
    const { warmup, issues } = importNotebook(tasks, solutions, 'w.py');
    expect(issues).toEqual([]);
    expect(warmup?.meta.title).toBe('Pandas warmup');
    expect(warmup?.intro).toBe('Some intro.');
    expect(warmup?.setup).toBe('import pandas as pd');
    expect(warmup?.tasks.map((t) => [t.title, t.hint, t.starter, t.solution])).toEqual([
      ['Make a frame', 'Use `pd.DataFrame`.', '# Your code here', 'df = pd.DataFrame({"a": [1]})'],
      ['Zeilen zählen', undefined, '# Your code here', 'len(df)'],
    ]);
    expect(importNotebook('{"cells": []}').issues[0]?.message).toMatch(/^no tasks found/);
    expect(importNotebook('not a notebook').issues[0]?.message).toMatch(/^no tasks found|^not a notebook/);
  });

  it('finds packages and data URLs, and points the setup at a snapshot', () => {
    expect(detectPackages('from sklearn.cluster import KMeans\nimport numpy as np\nsns.relplot()')).toEqual(['numpy', 'scikit-learn', 'seaborn']);
    const setup = 'sheet_id = "abc"\nurl = f"https://docs.google.com/spreadsheets/d/{sheet_id}/export?format=csv"\ndf = pd.read_csv(url)';
    const [found] = findDataUrls(setup);
    expect(found?.url).toBe('https://docs.google.com/spreadsheets/d/abc/export?format=csv');
    expect(withSnapshot(setup, found!.literal, 'sheet.csv')).toBe('sheet_id = "abc"\nurl = "/data/sheet.csv"\ndf = pd.read_csv(url)');
  });

  it('finds Google Drive files behind the usual helper and drops the helper once they are replaced', () => {
    const setup = [
      'def import_csv(url):',
      '  path = "https://drive.google.com/uc?export=download&id="+url.split("/")[-2]',
      '  return pd.read_csv(path)',
      'orders_url = "https://drive.google.com/file/d/AAA/view?usp=drive_link"',
      "brands_url = 'https://drive.google.com/file/d/BBB/view?usp=sharing'",
      'orders_df = import_csv(orders_url)',
      'brands_df = import_csv(brands_url)',
    ].join('\n');
    const found = findDataUrls(setup);
    expect(found.map((f) => [f.url, f.variable])).toEqual([
      ['https://drive.google.com/uc?export=download&id=AAA', 'orders_url'],
      ['https://drive.google.com/uc?export=download&id=BBB', 'brands_url'],
    ]);
    expect(found.map((f) => dataFileName(f))).toEqual(['orders.csv', 'brands.csv']);
    // One replaced: the helper stays for the other.
    const half = withSnapshot(setup, found[0]!.literal, 'orders.csv');
    expect(half).toContain('orders_url = "/data/orders.csv"');
    expect(half).toContain('"https://drive.google.com/uc?export=download&id="+url.split("/")[-2]');
    expect(withSnapshot(half, found[1]!.literal, 'brands.csv')).toContain('  path = url\n');
    expect(dataFileName({ url: 'https://x.org/data/food.csv?raw=1', literal: '' }, new Set(['food.csv']))).toBe('food-2.csv');
  });

  it('takes "Question" headings, and numbered ones in notebooks without such words; reads solutions alone', () => {
    const cell = (type: string, source: string) => ({ cell_type: type, source });
    const nb = (cells: object[]) => JSON.stringify({ cells });
    const numbered = nb([
      cell('markdown', '#### 1. What is ETL?'),
      cell('markdown', '**Your Answer Here:**'),
      cell('markdown', '##### Hint'),
      cell('markdown', 'Extract, transform, load.'),
      cell('markdown', '#### 2. Where does our project fit in?'),
      cell('markdown', '#### BONUS: What is a data lake?'),
    ]);
    expect(importNotebook(numbered).warmup?.tasks.map((t) => [t.title, t.bonus, t.hint])).toEqual([
      ['What is ETL?', false, 'Extract, transform, load.'],
      ['Where does our project fit in?', false, undefined],
      ['What is a data lake?', true, undefined],
    ]);
    // With "Exercise" headings, "1. …" is part of a task's text.
    const exercises = nb([cell('markdown', '## Exercise 1: Load'), cell('markdown', '### 1. First this'), cell('code', 'x = 1')]);
    expect(importNotebook(exercises).warmup?.tasks.map((t) => t.title)).toEqual(['Load']);
    // Colab's <br> in a heading is a space in the title.
    expect(importNotebook(nb([cell('markdown', '#### Exercise 1: Plot it<br> (Bonus: weekly)<br>')])).warmup?.tasks[0]?.title).toBe('Plot it (Bonus: weekly)');
    const questions = nb([cell('code', 'import pandas as pd'), cell('markdown', '## Question 1: Feature names'), cell('code', '# your code here baby!'), cell('markdown', '## Question 2: Importances')]);
    expect(importNotebook(questions).warmup?.tasks.map((t) => t.title)).toEqual(['Feature names', 'Importances']);
    expect(notebookSolutions(nb([cell('markdown', '## Question 1: A'), cell('code', 'a = 1'), cell('markdown', '## Question 2: B'), cell('code', '# Your code here')]))).toEqual(['a = 1', '']);
    expect(notebookSolutions('not a notebook')).toEqual([]);
    // A solution cell that kept the placeholder line above the code.
    expect(notebookSolutions(nb([cell('markdown', '## Task 1: A'), cell('code', '# Your code here\nfrom x import y\ny()')]))).toEqual(['from x import y\ny()']);
  });
});

describe('importing SQL warmup scripts', () => {
  it('turns the fixture pair into a series with tasks, hints, solutions, alternatives and setup', () => {
    const { warmups, issues } = importSqlWarmups(tasksSql, solutionSql);
    expect(issues.map((i) => i.message)).toEqual(['SQL-1 has no tasks and was skipped']);
    expect(warmups.map((w) => [w.meta.id, w.meta.title, w.meta.series, w.meta.order, w.tasks.length])).toEqual([
      ['sql-warmup-2', 'SQL-2 warmup: math - CTEs, etc.', 'sql-warmups', 2, 2],
      ['sql-warmup-3', 'SQL-3 warmup: CTEs, etc. - window functions', 'sql-warmups', 3, 1],
      ['sql-warmup-4', 'SQL-4 warmup: window functions - stored routines', 'sql-warmups', 4, 2],
    ]);
    const [two, three, four] = warmups as [(typeof warmups)[0], (typeof warmups)[0], (typeof warmups)[0]];
    expect(two.tasks[0]).toMatchObject({ title: 'What is the average sales price of paintings?', solution: 'SELECT AVG(sale_price)\nFROM product_prices;', alternatives: [], check: 'result' });
    expect(two.tasks[1]!.solution).toMatch(/^-- we need the results from the first query to be able to do this\n-- avg_price = 413.60\nSELECT/);
    expect(two.tasks[1]!.alternatives).toEqual([expect.stringMatching(/^-- using a subquery \(after lectures of this day\)\nSELECT[\s\S]*\(SELECT AVG\(sale_price\)[\s\S]*\);$/)]);
    expect(three.tasks[0]).toMatchObject({ title: expect.stringMatching(/^For every work, display its name/), hint: 'you can also join a CTE with another table' });
    expect(three.tasks[0]!.solution).toMatch(/^WITH avg_price_museum AS/);
    expect(three.tasks[0]!.alternatives).toEqual([expect.stringMatching(/^-- using window function\nSELECT/)]);
    expect(four.setup).toMatch(/^CREATE TEMPORARY TABLE nationalities_musem AS \(/);
    expect(four.tasks.map((t) => t.solution)).toEqual(['SELECT * FROM nationalities_musem;', 'SELECT * FROM nationalities_musem\nWHERE rank_ = 1;']);
    // The imported warmups are valid files once courses are set.
    for (const w of warmups) expect(parseWarmup(serializeWarmup({ ...w, meta: { ...w.meta, courses: ['data-analytics'] } }), 'x.md').issues).toEqual([]);
  });
});
