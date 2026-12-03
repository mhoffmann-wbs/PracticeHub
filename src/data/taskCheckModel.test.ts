import { describe, expect, it } from 'vitest';
import { checksVersion, codeBlocks, codeOf, needsRun, newCheckId, notebookCode, tally, type TaskChecks } from './taskCheckModel';

const file = (name: string, text: string) => ({ name, bytes: new TextEncoder().encode(text) });

const notebook = JSON.stringify({
  cells: [
    { cell_type: 'markdown', source: ['# Title'] },
    { cell_type: 'code', source: ['%matplotlib inline\n', 'import pandas as pd\n', 'x = 1'] },
    { cell_type: 'code', source: '!pip install foo\ny = x + 1' },
  ],
});

describe('code to check', () => {
  it('reads code cells of a notebook without magics', () => {
    expect(notebookCode(notebook)).toBe('import pandas as pd\nx = 1\n\ny = x + 1');
    expect(notebookCode('not json')).toBeUndefined();
  });

  it('finds fenced blocks of the language', () => {
    const text = 'Intro\n```python\na = 1\n```\n```sql\nSELECT 1;\n```\n```py\nb = 2\n```';
    expect(codeBlocks(text, 'python')).toEqual(['a = 1\n', 'b = 2\n']);
    expect(codeBlocks(text, 'sql')).toEqual(['SELECT 1;\n']);
  });

  it('prefers .py files, then notebooks, then the text', () => {
    expect(codeOf('python', [file('b.py', 'b = 2'), file('a.py', 'a = 1'), file('n.ipynb', notebook)], '')).toBe('a = 1\n\nb = 2');
    expect(codeOf('python', [file('n.ipynb', notebook)], '```python\nz = 0\n```')).toBe('import pandas as pd\nx = 1\n\ny = x + 1');
    expect(codeOf('python', [file('notes.md', '# hi')], '```python\nz = 0\n```')).toBe('z = 0\n');
    expect(codeOf('python', [], 'no code')).toBeUndefined();
    expect(codeOf('sql', [file('q.sql', 'SELECT 1;')], '')).toBe('SELECT 1;');
    expect(codeOf('sql', [], '```sql\nSELECT 2;\n```')).toBe('SELECT 2;\n');
  });
});

describe('when checks run', () => {
  const checks: TaskChecks = { language: 'python', dataset: null, packages: [], checks: [{ id: 'c1', title: 'x', code: 'assert x == 1' }] };
  const version = checksVersion(checks);
  const results = { round: 1, submittedAt: 5, version, results: [{ id: 'c1', ok: true, reason: 'passed' as const }] };

  it('changes the version with the checks', () => {
    expect(checksVersion({ ...checks, packages: ['pandas'] })).not.toBe(version);
    expect(checksVersion({ ...checks })).toBe(version);
  });

  it('runs for new rounds, replaced submissions and changed checks, not for nothing handed in', () => {
    expect(needsRun({ round: 1, submittedAt: 5 }, results, version)).toBe(false);
    expect(needsRun({ round: 1, submittedAt: 5 }, undefined, version)).toBe(true);
    expect(needsRun({ round: 2, submittedAt: 9 }, results, version)).toBe(true);
    expect(needsRun({ round: 1, submittedAt: 7 }, results, version)).toBe(true);
    expect(needsRun({ round: 1, submittedAt: 5 }, results, 'other')).toBe(true);
    expect(needsRun({ round: 1, submittedAt: null }, undefined, version)).toBe(false);
  });

  it('counts passed checks and makes new ids', () => {
    expect(tally({ ...results, results: [...results.results, { id: 'c2', ok: false, reason: 'assert' }] })).toEqual({ passed: 1, total: 2 });
    expect(newCheckId([{ id: 'c1' }, { id: 'c3' }])).toBe('c4');
    expect(newCheckId([{ id: 'c2' }])).toBe('c3');
    expect(newCheckId([])).toBe('c1');
  });
});
