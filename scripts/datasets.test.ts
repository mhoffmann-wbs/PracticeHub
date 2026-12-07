import { describe, expect, it } from 'vitest';
import { datasetFileSchema, serializeDatasetFile } from '../src/content/datasets.ts';
import { tablesToMySqlDump } from '../src/content/importers/tables.ts';
import { parseYaml } from '../src/content/yaml.ts';
import { inspectDump } from '../src/runners/sqlCore.ts';
import { readContentFiles } from './contentFiles.ts';
import { loadSqlJs } from './datasets.ts';

describe('datasets', () => {
  it('dataset.yml round-trips through the editor’s serializer', () => {
    const ymls = [...readContentFiles('content'), ...readContentFiles('tests/fixtures/content')].filter((f) => f.path.endsWith('/dataset.yml'));
    expect(ymls.length).toBeGreaterThan(2);
    for (const f of ymls) expect(serializeDatasetFile(parseYaml(f.text, datasetFileSchema, f.path).data!)).toBe(f.text);
  });

  it('CSV tables build into the database students get', async () => {
    const { dump } = tablesToMySqlDump([{ source: 'scores.csv', rows: [['student', 'score', 'grade'], ['Ann', '9.5', '1'], ["D'Arcy", '', '2']] }]);
    const report = inspectDump(await loadSqlJs(), dump);
    expect(report.errors).toEqual([]);
    expect(report.tables).toEqual([{ name: 'scores', kind: 'table', columns: ['student', 'score', 'grade'], types: ['TEXT', 'DOUBLE', 'BIGINT'], rows: 2, primaryKey: [], notNull: [], unique: [], foreignKeys: [] }]);
  });

  it('reports statements a dump can’t run and routines it leaves out', async () => {
    const report = inspectDump(await loadSqlJs(), 'CREATE TABLE `t` (`a` int);\nINSERT INTO `nope` VALUES (1);\nDELIMITER ;;\nCREATE FUNCTION f() RETURNS int BEGIN RETURN 1; END ;;\nDELIMITER ;\n');
    expect(report.tables.map((t) => t.name)).toEqual(['t']);
    expect(report.errors).toEqual([{ statement: 'INSERT INTO `nope` VALUES (1)', error: 'no such table: nope' }]);
    expect(report.dropped).toEqual(['function f']);
  });
});
