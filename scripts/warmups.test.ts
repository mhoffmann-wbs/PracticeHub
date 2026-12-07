import { gunzipSync } from 'node:zlib';
import { unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { buildContent } from '../src/content/build.ts';
import { parseWarmup } from '../src/content/warmups/parse.ts';
import { checkPython, restartPython, runPython, verifyPythonSolutions } from '../src/runners/pythonCore.ts';
import { checkSql, describeDatabase, runSql } from '../src/runners/sqlCore.ts';
import { readContentFiles } from './contentFiles.ts';
import { buildDatasetAssets, loadSqlJs } from './datasets.ts';
import { nodeEngine, nodePython, writeDataFiles } from './python.ts';

// Every warmup in content/ against its real dataset: the solutions run, and alternative solutions
// give the same result (within the task's tolerance), so "Check" can trust them. Python warmups
// run in Pyodide under Node (packages are downloaded once, so the first run takes a while).

const PYTHON_TIMEOUT_MS = 300_000;

describe('warmups in content/', async () => {
  const files = readContentFiles('content');
  const { issues } = buildContent(files);
  const assets = await buildDatasetAssets(files);
  const SQL = await loadSqlJs();
  const bases = new Map([...assets.outputs].filter(([path]) => path.endsWith('.gz')).map(([path, gz]) => [path, gunzipSync(gz)]));

  it('build without errors', () => {
    expect([...issues, ...assets.issues].filter((i) => i.severity === 'error')).toEqual([]);
  });

  for (const file of files.filter((f) => f.path.startsWith('warmups/'))) {
    const warmup = parseWarmup(file.text, file.path).warmup!;
    if (warmup.meta.language === 'python') {
      it(`${file.path}: every solution passes its check`, async () => {
        const py = await nodePython(warmup.meta.packages);
        const dataset = warmup.meta.dataset ? assets.outputs.get(`datasets/${warmup.meta.dataset}.zip`) : undefined;
        if (dataset) writeDataFiles(py, unzipSync(dataset));
        const reports = await verifyPythonSolutions(nodeEngine(py), warmup);
        expect(reports.filter((r) => r.status !== 'ok')).toEqual([]);
        expect(reports).toHaveLength(warmup.tasks.filter((t) => t.solution !== undefined).length + warmup.tasks.reduce((n, t) => n + t.alternatives.length, 0));
      }, PYTHON_TIMEOUT_MS);
      continue;
    }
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
    // Keys survive the conversion, for the diagram.
    expect(tables.find((t) => t.name === 'works')).toMatchObject({
      primaryKey: ['work_id'],
      notNull: ['work_id'],
      foreignKeys: [
        { from: ['museum_id'], table: 'museums', to: ['museum_id'] },
        { from: ['artist_id'], table: 'artists', to: ['artist_id'] },
      ],
    });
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

  it('the Python test warmup’s solutions pass their checks', async () => {
    const warmup = parseWarmup(files.find((f) => f.path === 'warmups/python-basics-warmup.md')!.text, 'x.md').warmup!;
    const py = await nodePython(warmup.meta.packages);
    writeDataFiles(py, unzipSync(assets.outputs.get('datasets/grades.zip')!));
    expect((await verifyPythonSolutions(nodeEngine(py), warmup)).map((r) => r.status)).toEqual(['ok', 'ok', 'ok']);
  }, PYTHON_TIMEOUT_MS);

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

describe('the Python runner', () => {
  const python = () => nodePython(['pandas']);
  const ref = (...code: string[]) => code.map((c, i) => ({ name: `solution ${i + 1}`, code: c }));

  it('runs cells in one namespace, shows the last value and cleans up tracebacks', async () => {
    const py = await python();
    expect(restartPython(py, 'import pandas as pd\ndf = pd.DataFrame({"a": [1, 2.5, None], "b": ["x", "y", "z"]}, index=["r1", "r2", "r3"])')).toMatchObject({ ok: true });
    expect(runPython(py, 'df', 'task 1')).toMatchObject({ ok: true, value: { kind: 'table', columns: ['', 'a', 'b'], rows: [['r1', 1, 'x'], ['r2', 2.5, 'y'], ['r3', null, 'z']], rowCount: 3 } });
    expect(runPython(py, 'x = 2\nx * 21', 'task 2')).toMatchObject({ value: { kind: 'text', text: '42' } });
    expect(runPython(py, 'x;', 'task 2')).not.toHaveProperty('value');
    const error = runPython(py, 'print("before")\ny = x / 0', 'task 3');
    expect(error).toMatchObject({ ok: false, output: 'before\n' });
    expect(error.error).toMatch(/^Traceback \(most recent call last\):\n {2}File "<task 3>", line 2/);
    expect(error.error).toMatch(/ZeroDivisionError: division by zero$/);
    expect(runPython(py, 'input("name?")', 'task 4').error).toMatch(/input\(\) is not available here/);
    // A task's setup runs before its code.
    expect(runPython(py, 'z + 1', 'task 5', 'z = 1')).toMatchObject({ value: { text: '2' } });
    // A restart forgets everything.
    restartPython(py, '');
    expect(runPython(py, 'x', 'task 6').error).toMatch(/NameError: name 'x' is not defined/);
  }, PYTHON_TIMEOUT_MS);

  it('compares a variable with the solution’s, with tolerance and across list, array and Series', async () => {
    const py = await python();
    restartPython(py, 'import pandas as pd\nimport numpy as np');
    const spec = (variable: string, ...code: string[]) => ({ kind: 'variable' as const, variable, reference: ref('import pandas as pd\nimport numpy as np', ...code) });
    expect(checkPython(py, 'total = 0.1 + 0.2', 'task 1', spec('total', 'total = 0.3')).verdict).toEqual({ ok: true });
    expect(checkPython(py, 'total = 3', 'task 1', spec('total', 'total = 0.3')).verdict).toMatchObject({ ok: false, reason: 'value', detail: 'expected 0.3, got 3' });
    expect(checkPython(py, 'total = np.float64(2.5)', 'task 1', spec('total', 'total = np.int64(2)')).verdict).toMatchObject({ detail: 'expected 2, got 2.5' });
    expect(checkPython(py, 'pass', 'task 1', spec('missing', 'missing = 1')).verdict).toEqual({ ok: false, reason: 'missing', name: 'missing' });
    expect(checkPython(py, 'v = [1, 2, 3]', 'task 1', spec('v', 'v = np.array([1, 2, 3])')).verdict).toEqual({ ok: true });
    expect(checkPython(py, 'v = [1, 2]', 'task 1', spec('v', 'v = np.array([1, 2, 3])')).verdict).toMatchObject({ reason: 'shape', expected: '(3,)', actual: '(2,)' });
    expect(checkPython(py, 'v = {"a": 1}', 'task 1', spec('v', 'v = np.array([1, 2, 3])')).verdict).toMatchObject({ reason: 'type', expected: 'ndarray', actual: 'dict' });
    expect(checkPython(py, 'df = pd.DataFrame({"a": [1.0, 2.0]})', 'task 1', spec('df', 'df = pd.DataFrame({"a": [1, 2]})')).verdict).toEqual({ ok: true });
    expect(checkPython(py, 'df = pd.DataFrame({"a": [1, 5]})', 'task 1', spec('df', 'df = pd.DataFrame({"a": [1, 2]})')).verdict).toMatchObject({ reason: 'value', detail: expect.stringContaining('values are different') });
    // The tolerance is absolute.
    expect(checkPython(py, 'r = 0.24', 'task 1', { ...spec('r', 'r = 0.2'), tolerance: 0.05 }).verdict).toEqual({ ok: true });
  }, PYTHON_TIMEOUT_MS);

  it('compares printed output, runs asserts on a copy, and reports a broken solution', async () => {
    const py = await python();
    restartPython(py, '');
    const output = (...code: string[]) => ({ kind: 'output' as const, reference: ref(...code) });
    expect(checkPython(py, 'print(" hello ")', 'task 1', output('print(" hello")')).verdict).toEqual({ ok: true });
    expect(checkPython(py, 'print(1)\nprint(3)', 'task 1', output('print(1)\nprint(2)')).verdict).toEqual({ ok: false, reason: 'output', line: 2, expected: '2', actual: '3' });
    const asserts = { kind: 'assert' as const, code: 'assert n == 3, "n should be 3"\nn = 99' };
    expect(checkPython(py, 'n = 2', 'task 2', asserts).verdict).toEqual({ ok: false, reason: 'assert', detail: 'n should be 3' });
    expect(checkPython(py, 'n = 3', 'task 2', asserts).verdict).toEqual({ ok: true });
    expect(runPython(py, 'n', 'task 3').value).toEqual({ kind: 'text', text: '3' });
    expect(checkPython(py, 'm = 1', 'task 2', { kind: 'assert', code: 'assert q' }).verdict).toEqual({ ok: false, reason: 'checkError', detail: "NameError: name 'q' is not defined" });
    expect(checkPython(py, 'm = 1', 'task 4', output('1/0')).solutionError).toMatch(/ZeroDivisionError/);
  }, PYTHON_TIMEOUT_MS);

  it('captures matplotlib figures as PNG', async () => {
    const py = await nodePython(['pandas', 'matplotlib']);
    restartPython(py, '');
    const run = runPython(py, 'import matplotlib.pyplot as plt\nplt.plot([1, 3, 2])\nplt.show()\nplt.figure()\nplt.bar(["a"], [1])', 'task 1');
    expect(run).toMatchObject({ ok: true, output: '' });
    expect(run.figures).toHaveLength(2);
    expect(run.figures[0]!.startsWith('iVBORw0KGgo')).toBe(true);
    expect(run).not.toHaveProperty('value');
    expect(runPython(py, '1', 'task 2').figures).toEqual([]);
  }, PYTHON_TIMEOUT_MS);
});
