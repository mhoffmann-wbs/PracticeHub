import { describe, expect, it } from 'vitest';
import tasksSql from '../../../tests/fixtures/warmups/sql-museum.sql?raw';
import solutionSql from '../../../tests/fixtures/warmups/sql-museum.solution.sql?raw';
import { buildContent } from '../build';
import type { SourceFile } from '../contentType';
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
      'x.md:9: unknown section "### Notes" (use Hint, Starter, Setup, Solution or Alternative solution)',
      'x.md:6: check=result needs a "### Solution"',
    ]);
  });

  it('builds the item without solutions and the key, with the dataset', () => {
    const result = buildContent([...vocab, { path: 'warmups/sql-2.md', text: WARMUP }]);
    expect(result.issues.map(formatIssue)).toEqual([]);
    expect(result.catalog?.datasets).toEqual([{ id: 'museum', title: 'Museums', file: 'datasets/museum.sqlite.gz', version: expect.any(String) }]);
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
