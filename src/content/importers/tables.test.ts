import { describe, expect, it } from 'vitest';
import { convertMySqlDump } from '../sql/mysql';
import { columnType, sqlName, tablesToMySqlDump } from './tables';

describe('tablesToMySqlDump', () => {
  it('names tables and columns so students can type them', () => {
    expect(sqlName('Food preferences', 'data')).toBe('food_preferences');
    expect(sqlName('hamburger (meat)', 'c')).toBe('hamburger_meat');
    expect(sqlName('Größe', 'c')).toBe('grosse');
    expect(sqlName('2024 sales', 'data')).toBe('_2024_sales');
    expect(sqlName('—', 'column_3')).toBe('column_3');
  });

  it('infers whole numbers, other numbers and text', () => {
    expect(columnType(['1', '-20', ''])).toBe('int');
    expect(columnType(['1', '2.5', '1e3'])).toBe('double');
    expect(columnType(['007', '12'])).toBe('text');
    expect(columnType(['2024-01-02'])).toBe('text');
    expect(columnType(['', ''])).toBe('text');
  });

  it('writes a dump the converter reads, with escaped strings, NULLs and unique names', () => {
    const { dump, tables, issues } = tablesToMySqlDump([
      { source: 'pets.csv', rows: [['Name', 'Age', 'name', ''], ["O'Malley", '3', 'a\\b', 'x'], ['Line\nbreak', '', '', '', 'extra']] },
      { source: 'empty.csv', rows: [['a']] },
    ]);
    expect(tables).toEqual([{ name: 'pets', columns: ['name', 'age', 'name_2', 'column_4'], types: ['text', 'int', 'text', 'text'], rows: 2 }]);
    expect(issues.map((i) => `${i.severity} ${i.file}:${i.line ?? ''} ${i.message}`)).toEqual([
      'warning pets.csv:3 more cells than the header has columns; the extra cells are left out',
      'error empty.csv: needs a header row and at least one row of data',
    ]);
    expect(dump).toContain("INSERT INTO `pets` VALUES ('O\\'Malley',3,'a\\\\b','x'),('Line\\nbreak',NULL,NULL,NULL);");
    expect(convertMySqlDump(dump).tables).toEqual(['pets']);
  });
});
