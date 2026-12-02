// Comparing a student's result set with the reference solution's (docs/plan/10-warmups-sql.md).
// Node-safe: used by the runner worker and by the content tests.

export type Cell = number | string | null | Uint8Array;

export interface ResultSet {
  columns: string[];
  rows: Cell[][];
}

export interface CompareOptions {
  /** Row order matters (`check=result-ordered`). */
  ordered?: boolean;
  /** Numbers may differ by this much (`tolerance=0.01`). */
  tolerance?: number;
  /** Match columns by position (default) or by name, ignoring case. */
  columns?: 'positions' | 'names';
}

export type Verdict =
  | { ok: true }
  | { ok: false; reason: 'columns'; expected: number; actual: number; missingNames?: string[] }
  | { ok: false; reason: 'rows'; expectedRows: number; actualRows: number; missing: Cell[][]; extra: Cell[][]; firstDifference?: number };

/** How many differing rows a verdict shows. */
export const SAMPLE_ROWS = 5;

/** A cell as a number if it is one (also numbers written as text, a MySQL habit), else undefined. */
function numberOf(cell: Cell): number | undefined {
  if (typeof cell === 'number') return cell;
  if (typeof cell === 'string' && /^-?\d+(\.\d+)?$/.test(cell.trim())) return Number(cell);
  return undefined;
}

function cellKey(cell: Cell): string {
  if (cell === null) return 'null';
  if (cell instanceof Uint8Array) return `b:${[...cell].join(',')}`;
  const n = numberOf(cell);
  return n !== undefined ? `n:${Math.round(n * 1e9) / 1e9}` : `s:${cell}`;
}

const rowKey = (row: Cell[]) => row.map(cellKey).join('\u0001');
/** The row with its numbers left out: rows only match within the same signature. */
const signature = (row: Cell[]) => row.map((c) => (numberOf(c) !== undefined ? '#' : cellKey(c))).join('\u0001');
const numbers = (row: Cell[]) => row.flatMap((c) => numberOf(c) ?? []);

function rowsEqual(a: Cell[], b: Cell[], tolerance: number): boolean {
  if (a.length !== b.length || signature(a) !== signature(b)) return false;
  const x = numbers(a);
  const y = numbers(b);
  return x.every((v, i) => Math.abs(v - y[i]!) <= tolerance + 1e-9);
}

/** Compares numeric vectors in order (for pairing rows that differ only within the tolerance). */
function byNumbers(a: Cell[], b: Cell[]): number {
  const x = numbers(a);
  const y = numbers(b);
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i]! - y[i]!;
  return 0;
}

export function compareResults(actual: ResultSet, expected: ResultSet, options: CompareOptions = {}): Verdict {
  const tolerance = options.tolerance ?? 0;
  let rows = actual.rows;
  if (options.columns === 'names') {
    const names = actual.columns.map((c) => c.toLowerCase());
    const index = expected.columns.map((c) => names.indexOf(c.toLowerCase()));
    const missingNames = expected.columns.filter((_, i) => index[i] === -1);
    if (missingNames.length) return { ok: false, reason: 'columns', expected: expected.columns.length, actual: actual.columns.length, missingNames };
    rows = rows.map((r) => index.map((i) => r[i] ?? null));
  } else if (actual.columns.length !== expected.columns.length) {
    return { ok: false, reason: 'columns', expected: expected.columns.length, actual: actual.columns.length };
  }

  if (options.ordered) {
    const firstDifference = expected.rows.findIndex((row, i) => !rows[i] || !rowsEqual(rows[i]!, row, tolerance));
    if (firstDifference === -1 && rows.length === expected.rows.length) return { ok: true };
    const at = firstDifference === -1 ? expected.rows.length : firstDifference;
    return {
      ok: false,
      reason: 'rows',
      expectedRows: expected.rows.length,
      actualRows: rows.length,
      missing: expected.rows.slice(at, at + 1),
      extra: rows.slice(at, at + 1),
      firstDifference: at,
    };
  }

  // Order doesn't matter: compare as multisets.
  const { missing, extra } = tolerance > 0 ? matchWithTolerance(expected.rows, rows, tolerance) : matchExactly(expected.rows, rows);
  if (!missing.length && !extra.length) return { ok: true };
  return { ok: false, reason: 'rows', expectedRows: expected.rows.length, actualRows: rows.length, missing: missing.slice(0, SAMPLE_ROWS), extra: extra.slice(0, SAMPLE_ROWS) };
}

function matchExactly(expected: Cell[][], actual: Cell[][]): { missing: Cell[][]; extra: Cell[][] } {
  const counts = new Map<string, { n: number; row: Cell[] }>();
  for (const row of expected) {
    const key = rowKey(row);
    const entry = counts.get(key);
    if (entry) entry.n++;
    else counts.set(key, { n: 1, row });
  }
  const extra: Cell[][] = [];
  for (const row of actual) {
    const entry = counts.get(rowKey(row));
    if (entry && entry.n > 0) entry.n--;
    else extra.push(row);
  }
  return { missing: [...counts.values()].flatMap((e) => Array.from({ length: e.n }, () => e.row)), extra };
}

/** Rows with the same text cells are paired in numeric order when their numbers are within the tolerance. */
function matchWithTolerance(expected: Cell[][], actual: Cell[][], tolerance: number): { missing: Cell[][]; extra: Cell[][] } {
  const groups = new Map<string, { expected: Cell[][]; actual: Cell[][] }>();
  const group = (row: Cell[]) => {
    const key = signature(row);
    let g = groups.get(key);
    if (!g) groups.set(key, (g = { expected: [], actual: [] }));
    return g;
  };
  expected.forEach((row) => group(row).expected.push(row));
  actual.forEach((row) => group(row).actual.push(row));
  const missing: Cell[][] = [];
  const extra: Cell[][] = [];
  for (const g of groups.values()) {
    const a = [...g.expected].sort(byNumbers);
    const b = [...g.actual].sort(byNumbers);
    let i = 0;
    let j = 0;
    while (i < a.length && j < b.length) {
      if (rowsEqual(a[i]!, b[j]!, tolerance)) {
        i++;
        j++;
      } else if (byNumbers(a[i]!, b[j]!) < 0) missing.push(a[i++]!);
      else extra.push(b[j++]!);
    }
    missing.push(...a.slice(i));
    extra.push(...b.slice(j));
  }
  return { missing, extra };
}
