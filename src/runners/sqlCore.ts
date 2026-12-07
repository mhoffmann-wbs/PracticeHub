import type { Database, SqlJsStatic } from 'sql.js';
import { compareResults, type Cell, type CompareOptions, type ResultSet, type Verdict } from '../content/sql/compare.ts';
import { convertMySqlDump, mysqlToSqlite } from '../content/sql/mysql.ts';

// SQL execution shared by the worker and Node tests (ported from DataScienceEscapeRooms). Every run
// starts from a fresh copy of the dataset, so nothing a student does sticks. Only type imports
// from sql.js here.

export interface SqlTableInfo {
  name: string;
  kind: 'table' | 'view';
  columns: string[];
  types: string[];
  rows: number;
  /** The primary key's columns (none for views and tables without one). */
  primaryKey: string[];
  /** Columns declared NOT NULL (or part of the primary key). */
  notNull: string[];
  /** Column sets with a unique index (other than the primary key). */
  unique: string[][];
  /** Declared foreign keys: these columns refer to `columns` of `table`. */
  foreignKeys: { from: string[]; table: string; to: string[] }[];
}

/** Why a query failed, when there's a short explanation for MySQL habits. */
export type SqlHint = 'mysqlFunction' | 'noSuchTable' | 'noSuchColumn' | 'syntax';

export type RunOutcome =
  | { ok: true; columns: string[]; rows: Cell[][]; rowCount: number; ms: number }
  | { ok: true; columns: null; rows: []; rowCount: 0; ms: number }
  | { ok: false; error: string; hint?: SqlHint };

export type CheckOutcome = { ok: true; verdict: Verdict } | { ok: false; error: string; hint?: SqlHint; whose: 'yours' | 'solution' };

// ---- MySQL functions SQLite lacks ----

type Aggregate = { init: () => unknown; step: (state: unknown, ...values: unknown[]) => unknown; finalize: (state: unknown) => unknown };
type WithAggregates = Database & { create_aggregate: (name: string, aggregate: Aggregate) => Database };

const date = (v: unknown) => {
  if (v === null || v === undefined) return null;
  const d = new Date(typeof v === 'number' ? v : `${String(v).replace(' ', 'T')}${/^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? 'T00:00:00Z' : String(v).includes('T') || /Z|[+-]\d\d:?\d\d$/.test(String(v)) ? '' : 'Z'}`);
  return Number.isNaN(d.getTime()) ? null : d;
};
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const pad = (n: number, w = 2) => String(n).padStart(w, '0');
const iso = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const part = (fn: (d: Date) => number | string) => (v: unknown) => {
  const d = date(v);
  return d ? fn(d) : null;
};

/** MySQL's DATE_FORMAT, the common specifiers. */
function dateFormat(v: unknown, format: unknown): string | null {
  const d = date(v);
  if (!d || typeof format !== 'string') return null;
  const map: Record<string, string> = {
    Y: String(d.getUTCFullYear()),
    y: pad(d.getUTCFullYear() % 100),
    m: pad(d.getUTCMonth() + 1),
    c: String(d.getUTCMonth() + 1),
    d: pad(d.getUTCDate()),
    e: String(d.getUTCDate()),
    H: pad(d.getUTCHours()),
    i: pad(d.getUTCMinutes()),
    s: pad(d.getUTCSeconds()),
    M: MONTHS[d.getUTCMonth()]!,
    b: MONTHS[d.getUTCMonth()]!.slice(0, 3),
    W: DAYS[d.getUTCDay()]!,
    a: DAYS[d.getUTCDay()]!.slice(0, 3),
    '%': '%',
  };
  return format.replace(/%(.)/g, (m, c: string) => map[c] ?? m);
}

const variance = (sample: boolean): Aggregate => ({
  init: () => ({ n: 0, sum: 0, sq: 0 }),
  step: (s, v) => {
    const state = s as { n: number; sum: number; sq: number };
    if (typeof v === 'number') {
      state.n++;
      state.sum += v;
      state.sq += v * v;
    }
    return state;
  },
  finalize: (s) => {
    const { n, sum, sq } = s as { n: number; sum: number; sq: number };
    const d = sample ? n - 1 : n;
    return d > 0 ? Math.max(0, (sq - (sum * sum) / n) / d) : null;
  },
});
const sqrtOf = (a: Aggregate): Aggregate => ({ ...a, finalize: (s) => {
  const v = a.finalize(s) as number | null;
  return v === null ? null : Math.sqrt(v);
} });

/** Registers MySQL functions the student may use that SQLite doesn't have (architecture.md, Code runners). */
// sql.js registers a function for as many arguments as the JavaScript function declares, so
// functions with several forms are registered once per argument count.
const ARITY: ((f: (...a: unknown[]) => unknown) => (...a: unknown[]) => unknown)[] = [
  (f) => () => f(),
  (f) => (a) => f(a),
  (f) => (a, b) => f(a, b),
  (f) => (a, b, c) => f(a, b, c),
  (f) => (a, b, c, d) => f(a, b, c, d),
  (f) => (a, b, c, d, e) => f(a, b, c, d, e),
  (f) => (a, b, c, d, e, g) => f(a, b, c, d, e, g),
];

export function registerShims(db: Database): void {
  const fn = (name: string, f: (...args: unknown[]) => unknown, counts: number[] = [f.length]) => {
    for (const n of counts) db.create_function(name, ARITY[n]!(f) as Parameters<Database['create_function']>[1]);
  };
  fn('year', part((d) => d.getUTCFullYear()));
  fn('month', part((d) => d.getUTCMonth() + 1));
  fn('day', part((d) => d.getUTCDate()));
  fn('dayofmonth', part((d) => d.getUTCDate()));
  fn('hour', part((d) => d.getUTCHours()));
  fn('minute', part((d) => d.getUTCMinutes()));
  fn('second', part((d) => d.getUTCSeconds()));
  fn('quarter', part((d) => Math.floor(d.getUTCMonth() / 3) + 1));
  fn('dayname', part((d) => DAYS[d.getUTCDay()]!));
  fn('monthname', part((d) => MONTHS[d.getUTCMonth()]!));
  fn('dayofweek', part((d) => d.getUTCDay() + 1));
  fn('weekday', part((d) => (d.getUTCDay() + 6) % 7));
  fn('datediff', (a, b) => {
    const x = date(a);
    const y = date(b);
    return x && y ? Math.round((Date.UTC(x.getUTCFullYear(), x.getUTCMonth(), x.getUTCDate()) - Date.UTC(y.getUTCFullYear(), y.getUTCMonth(), y.getUTCDate())) / 86_400_000) : null;
  });
  fn('date_format', dateFormat);
  fn('now', () => new Date().toISOString().slice(0, 19).replace('T', ' '));
  fn('curdate', () => iso(new Date()));
  fn('current_date', () => iso(new Date()));
  fn('curtime', () => new Date().toISOString().slice(11, 19));
  fn('left', (s, n) => (s === null ? null : String(s).slice(0, Math.max(0, Number(n)))));
  fn('right', (s, n) => (s === null ? null : Number(n) > 0 ? String(s).slice(-Number(n)) : ''));
  fn('lcase', (s) => (s === null ? null : String(s).toLowerCase()));
  fn('ucase', (s) => (s === null ? null : String(s).toUpperCase()));
  fn('char_length', (s) => (s === null ? null : [...String(s)].length));
  fn('locate', (sub, s, start) => (sub === null || s === null ? null : String(s).indexOf(String(sub), Math.max(0, Number(start ?? 1) - 1)) + 1), [2, 3]);
  fn('greatest', (...args) => (args.some((a) => a === null) ? null : args.reduce((a, b) => ((b as number) > (a as number) ? b : a))), [2, 3, 4, 5, 6]);
  fn('least', (...args) => (args.some((a) => a === null) ? null : args.reduce((a, b) => ((b as number) < (a as number) ? b : a))), [2, 3, 4, 5, 6]);
  fn('truncate', (x, d) => (x === null ? null : Math.trunc(Number(x) * 10 ** Number(d)) / 10 ** Number(d)));
  fn('lpad', (s, n, p) => (s === null ? null : String(s).padStart(Number(n), String(p ?? ' ')).slice(0, Number(n))), [2, 3]);
  fn('rpad', (s, n, p) => (s === null ? null : String(s).padEnd(Number(n), String(p ?? ' ')).slice(0, Number(n))), [2, 3]);
  fn('repeat', (s, n) => (s === null ? null : String(s).repeat(Math.max(0, Number(n)))));
  fn('space', (n) => ' '.repeat(Math.max(0, Number(n))));
  fn('reverse', (s) => (s === null ? null : [...String(s)].reverse().join('')));
  const agg = db as WithAggregates;
  agg.create_aggregate('variance', variance(false));
  agg.create_aggregate('var_pop', variance(false));
  agg.create_aggregate('var_samp', variance(true));
  agg.create_aggregate('std', sqrtOf(variance(false)));
  agg.create_aggregate('stddev', sqrtOf(variance(false)));
  agg.create_aggregate('stddev_pop', sqrtOf(variance(false)));
  agg.create_aggregate('stddev_samp', sqrtOf(variance(true)));
}

/** MySQL functions without a shim, for the hint "this is MySQL-only". */
const MYSQL_ONLY = /no such function: (date_add|date_sub|str_to_date|timestampdiff|adddate|subdate|last_day|week|yearweek|from_unixtime|unix_timestamp|convert_tz|format|field|elt|find_in_set|soundex|bit_count|\w+)/i;

function hintFor(message: string): SqlHint | undefined {
  if (MYSQL_ONLY.test(message)) return 'mysqlFunction';
  if (/no such table/i.test(message)) return 'noSuchTable';
  if (/no such column/i.test(message)) return 'noSuchColumn';
  if (/syntax error/i.test(message)) return 'syntax';
  return undefined;
}

export function openDatabase(SQL: SqlJsStatic, base: Uint8Array | null): Database {
  const db = base ? new SQL.Database(base) : new SQL.Database();
  registerShims(db);
  return db;
}

/** The last statement's result (null when it returned no rows, e.g. CREATE). */
function execute(db: Database, sql: string): ResultSet | null {
  const results = db.exec(mysqlToSqlite(sql));
  const last = results.at(-1);
  return last ? { columns: last.columns, rows: last.values as Cell[][] } : null;
}

/** Runs setup, then the student's code, on a fresh copy; returns at most `maxRows` rows. */
export function runSql(SQL: SqlJsStatic, base: Uint8Array | null, setup: string, query: string, maxRows = 200): RunOutcome {
  const db = openDatabase(SQL, base);
  try {
    if (setup.trim()) execute(db, setup);
    const started = performance.now();
    const result = execute(db, query);
    const ms = Math.round(performance.now() - started);
    if (!result) return { ok: true, columns: null, rows: [], rowCount: 0, ms };
    return { ok: true, columns: result.columns, rows: result.rows.slice(0, maxRows), rowCount: result.rows.length, ms };
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    return { ok: false, error, hint: hintFor(error) };
  } finally {
    db.close();
  }
}

/** Runs the student's code and the reference solution (each on a fresh copy) and compares the results. */
export function checkSql(SQL: SqlJsStatic, base: Uint8Array | null, setup: string, query: string, solution: string, options: CompareOptions): CheckOutcome {
  const run = (sql: string): ResultSet | { error: string } => {
    const db = openDatabase(SQL, base);
    try {
      if (setup.trim()) execute(db, setup);
      return execute(db, sql) ?? { columns: [], rows: [] };
    } catch (e) {
      return { error: e instanceof Error ? e.message : String(e) };
    } finally {
      db.close();
    }
  };
  const yours = run(query);
  if ('error' in yours) return { ok: false, error: yours.error, hint: hintFor(yours.error), whose: 'yours' };
  const expected = run(solution);
  if ('error' in expected) return { ok: false, error: expected.error, whose: 'solution' };
  return { ok: true, verdict: compareResults(yours, expected, options) };
}

/** The dataset's tables and views with their columns and row counts, for the schema browser and autocompletion. */
export function describeDatabase(SQL: SqlJsStatic, base: Uint8Array | null): SqlTableInfo[] {
  const db = openDatabase(SQL, base);
  try {
    const names = db.exec("SELECT name, type FROM sqlite_schema WHERE type IN ('table', 'view') AND name NOT LIKE 'sqlite_%' ORDER BY type, name")[0]?.values ?? [];
    return names.map(([name, type]) => {
      const quoted = `"${String(name).replace(/"/g, '""')}"`;
      const cols = db.exec(`PRAGMA table_info(${quoted})`)[0]?.values ?? [];
      // Counting a view runs it; views here are small, but keep it cheap anyway.
      const rows = type === 'table' ? Number(db.exec(`SELECT COUNT(*) FROM ${quoted}`)[0]?.values[0]?.[0] ?? 0) : -1;
      // table_info: cid, name, type, notnull, default, pk (position in the key, 0 if not part of it).
      const primaryKey = cols.filter((c) => Number(c[5]) > 0).sort((a, b) => Number(a[5]) - Number(b[5])).map((c) => String(c[1]));
      const notNull = cols.filter((c) => Number(c[3]) === 1 || Number(c[5]) > 0).map((c) => String(c[1]));
      // index_list: seq, name, unique, origin (pk for the primary key's own index), partial.
      const indexes = type === 'table' ? (db.exec(`PRAGMA index_list(${quoted})`)[0]?.values ?? []) : [];
      const unique = indexes
        .filter((i) => Number(i[2]) === 1 && i[3] !== 'pk' && Number(i[4]) === 0)
        .map((i) => (db.exec(`PRAGMA index_info("${String(i[1]).replace(/"/g, '""')}")`)[0]?.values ?? []).map((c) => String(c[2])));
      // foreign_key_list: id, seq, table, from, to, …; one row per column of each key.
      const keys = new Map<number, { from: string[]; table: string; to: string[] }>();
      for (const f of type === 'table' ? (db.exec(`PRAGMA foreign_key_list(${quoted})`)[0]?.values ?? []) : []) {
        const key = keys.get(Number(f[0])) ?? { from: [], table: String(f[2]), to: [] };
        key.from.push(String(f[3]));
        key.to.push(String(f[4] ?? ''));
        keys.set(Number(f[0]), key);
      }
      return {
        name: String(name),
        kind: type === 'view' ? 'view' : 'table',
        columns: cols.map((c) => String(c[1])),
        types: cols.map((c) => String(c[2] ?? '')),
        rows,
        primaryKey,
        notNull,
        unique,
        foreignKeys: [...keys.entries()].sort(([a], [b]) => a - b).map(([, k]) => k),
      };
    });
  } finally {
    db.close();
  }
}

/** Builds a database from SQLite statements (a converted dump) and exports it. */
export function buildDatabase(SQL: SqlJsStatic, statements: readonly string[]): { bytes: Uint8Array; errors: { statement: string; error: string }[] } {
  const db = new SQL.Database();
  const errors: { statement: string; error: string }[] = [];
  try {
    db.exec('BEGIN');
    for (const s of statements) {
      try {
        db.exec(s);
      } catch (e) {
        errors.push({ statement: s.slice(0, 200), error: e instanceof Error ? e.message : String(e) });
      }
    }
    db.exec('COMMIT');
    db.exec('VACUUM');
    return { bytes: db.export(), errors };
  } finally {
    db.close();
  }
}

export interface DumpReport {
  tables: SqlTableInfo[];
  /** Statements SQLite refused (the site build refuses the dump then). */
  errors: { statement: string; error: string }[];
  /** Stored routines left out. */
  dropped: string[];
  /** Size of the built database in bytes. */
  size: number;
}

/** A MySQL dump converted and built as the site build does, and what came out (for the dataset editor). */
export function inspectDump(SQL: SqlJsStatic, text: string): DumpReport {
  const dump = convertMySqlDump(text);
  const { bytes, errors } = buildDatabase(SQL, dump.statements);
  return { tables: describeDatabase(SQL, bytes), errors, dropped: dump.dropped, size: bytes.length };
}
