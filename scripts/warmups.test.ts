import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { buildContent } from '../src/content/build.ts';
import { parseWarmup } from '../src/content/warmups/parse.ts';
import { checkSql, describeDatabase, runSql } from '../src/runners/sqlCore.ts';
import { readContentFiles } from './contentFiles.ts';
import { buildDatasetAssets, loadSqlJs } from './datasets.ts';

// Every warmup in content/ against its real dataset: the solutions run, and alternative solutions
// give the same result (within the task's tolerance), so "Check" can trust them.

describe('warmups in content/', async () => {
  const files = readContentFiles('content');
  const { issues } = buildContent(files);
  const assets = await buildDatasetAssets(files);
  const SQL = await loadSqlJs();
  const bases = new Map([...assets.outputs].map(([path, gz]) => [path, gunzipSync(gz)]));

  it('build without errors', () => {
    expect([...issues, ...assets.issues].filter((i) => i.severity === 'error')).toEqual([]);
  });

  for (const file of files.filter((f) => f.path.startsWith('warmups/'))) {
    const warmup = parseWarmup(file.text, file.path).warmup!;
    const base = warmup.meta.dataset ? bases.get(`datasets/${warmup.meta.dataset}.sqlite.gz`)! : null;
    for (const task of warmup.tasks.filter((t) => t.solution !== undefined)) {
      it(`${file.path} ${task.id}: the solution runs and alternatives agree`, () => {
        const setup = [warmup.setup, task.setup].filter(Boolean).join(';\n');
        const run = runSql(SQL, base, setup, task.solution!);
        expect(run).toMatchObject({ ok: true });
        for (const alternative of task.alternatives) {
          expect(checkSql(SQL, base, setup, alternative, task.solution!, { tolerance: task.tolerance, columns: task.columns, ordered: task.check === 'result-ordered' })).toEqual({ ok: true, verdict: { ok: true } });
        }
      });
    }
  }

  it('the museum dataset has every table of the dump', () => {
    const tables = describeDatabase(SQL, bases.get('datasets/museum.sqlite.gz')!);
    expect(tables.map((t) => `${t.name}:${t.kind}`)).toEqual([
      'artists:table', 'canvas_sizes:table', 'image_links:table', 'museum_hours:table', 'museums:table', 'product_prices:table', 'subjects:table', 'works:table', 'pivoted_data:view',
    ]);
    expect(tables.find((t) => t.name === 'product_prices')?.rows).toBe(109_660);
  });
});

describe('the test dump (tests/fixtures/content)', async () => {
  const files = readContentFiles('tests/fixtures/content');
  const assets = await buildDatasetAssets(files);
  const SQL = await loadSqlJs();
  const base = gunzipSync(assets.outputs.get('datasets/museum.sqlite.gz')!);

  it('converts to SQLite with every table, the view and the rows', () => {
    expect(assets.issues).toEqual([]);
    expect(describeDatabase(SQL, base).map((t) => `${t.name}:${t.rows}`)).toEqual(['artists:4', 'museums:3', 'product_prices:6', 'works:5', 'expensive:-1']);
    expect(runSql(SQL, base, '', "SELECT name FROM museums WHERE museum_id = 1; ")).toMatchObject({ rows: [["Musée d'Orsay"]] });
    expect(runSql(SQL, base, '', 'SELECT name FROM works WHERE work_id = 5')).toMatchObject({ rows: [['Still Life with "Fruit"']] });
    expect(runSql(SQL, base, '', 'SELECT COUNT(*) FROM expensive')).toMatchObject({ rows: [[2]] });
  });

  it('runs the test warmup’s solutions, with the temporary-table setup', () => {
    const warmup = parseWarmup(files.find((f) => f.path === 'warmups/sql-basics-warmup.md')!.text, 'x.md').warmup!;
    const [perMuseum, cheap] = warmup.tasks;
    expect(runSql(SQL, base, '', perMuseum!.solution!)).toMatchObject({ rowCount: 3 });
    expect(runSql(SQL, base, cheap!.setup!, cheap!.solution!)).toMatchObject({ rows: [[3]] });
  });
});

describe('the SQL runner', async () => {
  const SQL = await loadSqlJs();
  const db = new SQL.Database();
  db.exec("CREATE TABLE sales (id int, amount int, sold_at text); INSERT INTO sales VALUES (1, 10, '2026-03-15 10:30:00'), (2, 30, '2025-12-01'), (3, 20, NULL);");
  const base = db.export();
  db.close();

  it('runs MySQL habits: date and string functions, statistics, CREATE … AS (…), SHOW TABLES', () => {
    const r = runSql(SQL, base, '', "SELECT YEAR(sold_at), MONTHNAME(sold_at), DATEDIFF(sold_at, '2026-03-01'), DATE_FORMAT(sold_at, '%d.%m.%Y'), LEFT('abcdef', 2), GREATEST(1, 5, 3), TRUNCATE(1.279, 2) FROM sales WHERE id = 1");
    expect(r).toMatchObject({ ok: true, rows: [[2026, 'March', 14, '15.03.2026', 'ab', 5, 1.27]] });
    expect(runSql(SQL, base, '', 'SELECT STDDEV_SAMP(amount), VAR_POP(amount) FROM sales')).toMatchObject({ rows: [[10, 66.66666666666667]] });
    expect(runSql(SQL, base, '', 'CREATE TEMPORARY TABLE big AS (SELECT * FROM sales WHERE amount > 15); SELECT COUNT(*) FROM big')).toMatchObject({ rows: [[2]] });
    expect(runSql(SQL, base, '', 'SHOW TABLES')).toMatchObject({ columns: ['Tables'], rows: [['sales']] });
    expect(runSql(SQL, base, '', "SELECT LOCATE('b', 'abc'), LOCATE('b', 'abcb', 3), LEAST(4, 2, 9, 7)")).toMatchObject({ rows: [[2, 4, 2]] });
  });

  it('starts every run from a fresh copy, and explains common errors', () => {
    expect(runSql(SQL, base, '', 'DELETE FROM sales')).toMatchObject({ ok: true, columns: null });
    expect(runSql(SQL, base, '', 'SELECT COUNT(*) FROM sales')).toMatchObject({ rows: [[3]] });
    expect(runSql(SQL, base, '', "SELECT STR_TO_DATE('1.1.2020', '%d.%m.%Y')")).toMatchObject({ ok: false, hint: 'mysqlFunction' });
    expect(runSql(SQL, base, '', 'SELECT * FROM sale')).toMatchObject({ ok: false, hint: 'noSuchTable' });
    expect(runSql(SQL, base, '', 'SELECT * FROM sales', 2)).toMatchObject({ rowCount: 3, rows: [expect.anything(), expect.anything()] });
  });

  it('checks against the solution, telling whose query failed', () => {
    expect(checkSql(SQL, base, '', 'SELECT amount FROM sales', 'SELECT amount FROM sales WHERE amount > 15', {})).toMatchObject({ ok: true, verdict: { ok: false, reason: 'rows', extra: [[10]] } });
    expect(checkSql(SQL, base, '', 'SELEC 1', 'SELECT 1', {})).toMatchObject({ ok: false, whose: 'yours', hint: 'syntax' });
  });
});
