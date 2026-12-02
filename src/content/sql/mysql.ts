// MySQL → SQLite (docs/plan/10-warmups-sql.md). Node-safe and dependency-free: the content
// build converts dataset dumps with it, and the runner rewrites students' MySQL habits before
// SQLite sees them.

/**
 * Splits SQL into statements. MySQL syntax in, SQLite syntax out for literals: strings in single
 * or double quotes with backslash escapes become standard '...' strings; backtick identifiers
 * stay (SQLite reads them). Comments are dropped, except MySQL's versioned comments
 * (`/*!40101 ... *\/`), whose content MySQL runs. `DELIMITER` lines change the delimiter.
 */
export function splitStatements(text: string): string[] {
  const statements: string[] = [];
  // The statement so far, as pieces (dumps have statements of several megabytes).
  let parts: string[] = [];
  let blank = true;
  let delimiter = ';';
  // Nesting of versioned comments: their closing "*/" is skipped, the content kept.
  let versioned = 0;
  let i = 0;
  let runStart = 0;
  const add = (piece: string) => {
    if (!piece) return;
    parts.push(piece);
    if (blank && piece.trim()) blank = false;
  };
  const takeRun = () => add(text.slice(runStart, i));
  const flush = () => {
    if (!blank) statements.push(parts.join('').trim());
    parts = [];
    blank = true;
  };

  while (i < text.length) {
    const ch = text[i]!;
    if (blank && (ch === 'D' || ch === 'd') && (i === 0 || text[i - 1] === '\n')) {
      const m = /^DELIMITER[ \t]+(\S+)[^\n]*\n?/i.exec(text.slice(i, i + 200));
      if (m) {
        takeRun();
        delimiter = m[1]!;
        i += m[0].length;
        runStart = i;
        continue;
      }
    }
    if (ch === "'" || ch === '"') {
      takeRun();
      const end = readString(text, i, ch);
      add(`'${end.value.replace(/'/g, "''")}'`);
      i = runStart = end.next;
      continue;
    }
    if (ch === '`') {
      const end = text.indexOf('`', i + 1);
      i = end === -1 ? text.length : end + 1;
      continue;
    }
    if ((ch === '-' && text[i + 1] === '-' && /\s/.test(text[i + 2] ?? ' ')) || ch === '#') {
      takeRun();
      const end = text.indexOf('\n', i);
      i = runStart = end === -1 ? text.length : end;
      continue;
    }
    if (ch === '/' && text[i + 1] === '*') {
      takeRun();
      if (text[i + 2] === '!') {
        // Versioned comment: keep what's inside (skip the "/*!" and the version number).
        i += /^\/\*!\d*/.exec(text.slice(i, i + 12))![0].length;
        versioned++;
      } else {
        const end = text.indexOf('*/', i + 2);
        i = end === -1 ? text.length : end + 2;
      }
      add(' ');
      runStart = i;
      continue;
    }
    if (versioned > 0 && ch === '*' && text[i + 1] === '/') {
      takeRun();
      versioned--;
      i += 2;
      add(' ');
      runStart = i;
      continue;
    }
    if (ch === delimiter[0] && text.startsWith(delimiter, i)) {
      takeRun();
      flush();
      i = runStart = i + delimiter.length;
      continue;
    }
    i++;
  }
  takeRun();
  flush();
  return statements;
}

const ESCAPES: Record<string, string> = { '0': '\0', b: '\b', n: '\n', r: '\r', t: '\t', Z: '\x1a', '\\': '\\', "'": "'", '"': '"' };

/** A MySQL string literal from `start` (its opening quote): its value and the index after it. */
function readString(text: string, start: number, quote: string): { value: string; next: number } {
  let value = '';
  let i = start + 1;
  let run = i;
  while (i < text.length) {
    const ch = text[i]!;
    if (ch === '\\') {
      const next = text[i + 1] ?? '';
      // `\%` and `\_` keep their backslash (they matter in LIKE patterns), as in MySQL.
      value += text.slice(run, i) + (ESCAPES[next] ?? (next === '%' || next === '_' ? `\\${next}` : next));
      i += 2;
      run = i;
    } else if (ch === quote && text[i + 1] === quote) {
      value += text.slice(run, i) + quote;
      i += 2;
      run = i;
    } else if (ch === quote) return { value: value + text.slice(run, i), next: i + 1 };
    else i++;
  }
  return { value: value + text.slice(run, i), next: i };
}

export interface ConvertedDump {
  /** SQLite statements, in order. */
  statements: string[];
  /** Tables and views created. */
  tables: string[];
  views: string[];
  /** What couldn't be converted (stored functions, procedures, triggers, events). */
  dropped: string[];
}

/** Statements that only configure MySQL: left out silently. */
const IGNORED = [
  /^SET\b/i,
  /^(LOCK|UNLOCK)\s+TABLES\b/i,
  /^ALTER\s+TABLE\s+\S+\s+(DISABLE|ENABLE)\s+KEYS\b/i,
  /^CREATE\s+(DATABASE|SCHEMA)\b/i,
  /^USE\b/i,
  /^DROP\s+(FUNCTION|PROCEDURE|TRIGGER|EVENT)\b/i,
  /^(START\s+TRANSACTION|BEGIN|COMMIT|ROLLBACK)\b/i,
];

const unquote = (name: string) => name.replace(/^[`"]|[`"]$/g, '');

/** Converts a MySQL dump (mysqldump output) into SQLite statements. */
export function convertMySqlDump(text: string): ConvertedDump {
  const result: ConvertedDump = { statements: [], tables: [], views: [], dropped: [] };
  for (const statement of splitStatements(text)) {
    const s = statement.replace(/\s+/g, ' ').trim() === '' ? '' : statement;
    if (!s || IGNORED.some((re) => re.test(s.trimStart()))) continue;
    const routine = /^CREATE\s+(?:DEFINER\s*=\s*\S+\s+)?(FUNCTION|PROCEDURE|TRIGGER|EVENT)\s+(`[^`]+`|\w+)/i.exec(s.replace(/\s+/g, ' '));
    if (routine) {
      result.dropped.push(`${routine[1]!.toLowerCase()} ${unquote(routine[2]!)}`);
      continue;
    }
    if (/^CREATE\s+(TEMPORARY\s+)?TABLE\b/i.test(s)) {
      const converted = convertCreateTable(s);
      result.statements.push(...converted.statements);
      result.tables.push(converted.name);
      continue;
    }
    const view = /^CREATE\s+(?:OR\s+REPLACE\s+)?(?:ALGORITHM\s*=\s*\w+\s+)?(?:DEFINER\s*=\s*\S+\s+)?(?:SQL\s+SECURITY\s+\w+\s+)?VIEW\s+(`[^`]+`|\w+)\s+AS\s+([\s\S]*)$/i.exec(s);
    if (view) {
      const name = unquote(view[1]!);
      result.statements.push(`DROP VIEW IF EXISTS \`${name}\``, `CREATE VIEW \`${name}\` AS ${mysqlToSqlite(view[2]!)}`);
      if (!result.views.includes(name)) result.views.push(name);
      continue;
    }
    if (/^DROP\s+VIEW\b/i.test(s)) {
      result.statements.push(s.replace(/\s+(RESTRICT|CASCADE)\s*$/i, ''));
      continue;
    }
    if (/^INSERT\s+IGNORE\b/i.test(s)) {
      result.statements.push(s.replace(/^INSERT\s+IGNORE\b/i, 'INSERT OR IGNORE'));
      continue;
    }
    if (/^REPLACE\s+INTO\b/i.test(s)) {
      result.statements.push(s.replace(/^REPLACE\b/i, 'INSERT OR REPLACE'));
      continue;
    }
    result.statements.push(s);
  }
  return result;
}

/** CREATE TABLE in MySQL → SQLite, with its KEY lines as separate CREATE INDEX statements. */
function convertCreateTable(statement: string): { name: string; statements: string[] } {
  const head = /^CREATE\s+(TEMPORARY\s+)?TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(`[^`]+`|\w+)\s*\(/i.exec(statement);
  if (!head) return { name: '', statements: [statement] };
  const name = unquote(head[2]!);
  // The column list ends at the parenthesis matching the opening one; table options follow.
  let depth = 0;
  let end = head[0].length - 1;
  for (let i = end; i < statement.length; i++) {
    if (statement[i] === "'") i = statement.indexOf("'", i + 1);
    else if (statement[i] === '(') depth++;
    else if (statement[i] === ')' && --depth === 0) {
      end = i;
      break;
    }
  }
  const body = statement.slice(head[0].length, end);
  const definitions = splitTopLevel(body);
  const columns: string[] = [];
  const indexes: string[] = [];
  for (const def of definitions) {
    const d = def.trim();
    if (/^(FULLTEXT|SPATIAL)\s/i.test(d)) continue;
    const key = /^(UNIQUE\s+)?(?:KEY|INDEX)\s+(`[^`]+`|\w+)?\s*\(([\s\S]*)\)(?:\s+USING\s+\w+)?\s*$/i.exec(d);
    if (key) {
      const keyName = unquote(key[2] ?? `idx${indexes.length + 1}`);
      // Prefix lengths ("name(10)") don't exist in SQLite.
      const cols = (key[3] ?? '').replace(/\(\d+\)/g, '').replace(/\s+(ASC|DESC)\b/gi, '');
      indexes.push(`CREATE ${key[1] ? 'UNIQUE ' : ''}INDEX IF NOT EXISTS \`${name}_${keyName}\` ON \`${name}\` (${cols})`);
      continue;
    }
    columns.push(convertColumn(d));
  }
  return { name, statements: [`CREATE ${head[1] ? 'TEMPORARY ' : ''}TABLE \`${name}\` (\n  ${columns.join(',\n  ')}\n)`, ...indexes] };
}

/** Splits at commas outside parentheses and strings. */
function splitTopLevel(text: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "'") i = Math.max(i, text.indexOf("'", i + 1));
    else if (ch === '`') i = Math.max(i, text.indexOf('`', i + 1));
    else if (ch === '(') depth++;
    else if (ch === ')') depth--;
    else if (ch === ',' && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts.filter((p) => p.trim());
}

/** A column or constraint definition, without what SQLite doesn't know. */
function convertColumn(def: string): string {
  if (/^(PRIMARY\s+KEY|CONSTRAINT|FOREIGN\s+KEY|CHECK)\b/i.test(def)) return def.replace(/\s+USING\s+\w+/gi, '');
  return def
    .replace(/\b(enum|set)\s*\((?:'[^']*'|[^)])*\)/gi, 'TEXT')
    .replace(/\s+AUTO_INCREMENT\b/gi, '')
    .replace(/\s+(UNSIGNED|ZEROFILL)\b/gi, '')
    .replace(/\s+(CHARACTER\s+SET|CHARSET)\s+\w+/gi, '')
    .replace(/\s+COLLATE\s+\w+/gi, '')
    .replace(/\s+COMMENT\s+'(?:[^']|'')*'/gi, '')
    .replace(/\s+ON\s+UPDATE\s+CURRENT_TIMESTAMP(\(\d*\))?/gi, '')
    .replace(/\s+(VIRTUAL|STORED)\b/gi, '')
    .replace(/\s+INVISIBLE\b/gi, '');
}

/**
 * Students' MySQL in SQLite: `CREATE TABLE … AS (SELECT …)` loses its parentheses, `SHOW TABLES`,
 * `DESCRIBE t` and `SHOW COLUMNS FROM t` become queries on the schema, `USE …` is dropped.
 * Works statement by statement; everything else passes unchanged.
 */
export function mysqlToSqlite(sql: string): string {
  return splitStatements(sql)
    .map((s) => {
      if (/^USE\s/i.test(s)) return '';
      if (/^SHOW\s+(FULL\s+)?TABLES\b/i.test(s)) return "SELECT name AS `Tables` FROM sqlite_schema WHERE type IN ('table', 'view') AND name NOT LIKE 'sqlite_%' ORDER BY name";
      const describe = /^(?:DESCRIBE|DESC|EXPLAIN|SHOW\s+(?:FULL\s+)?(?:COLUMNS|FIELDS)\s+FROM)\s+(`[^`]+`|\w+)\s*$/i.exec(s);
      if (describe) {
        const table = unquote(describe[1]!).replace(/'/g, "''");
        return `SELECT name AS \`Field\`, type AS \`Type\`, CASE WHEN "notnull" THEN 'NO' ELSE 'YES' END AS \`Null\`, CASE WHEN pk THEN 'PRI' ELSE '' END AS \`Key\`, dflt_value AS \`Default\` FROM pragma_table_info('${table}')`;
      }
      const createAs = /^(CREATE\s+(?:TEMPORARY\s+)?TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:`[^`]+`|\w+)\s+AS)\s*\(([\s\S]*)\)\s*$/i.exec(s);
      if (createAs) return `${createAs[1]} ${createAs[2]!.trim()}`;
      return s;
    })
    .filter(Boolean)
    .join(';\n');
}

/** MySQL features the browser's SQLite can't run, as short warnings (statement types, not every function). */
export function mysqlWarnings(sql: string): string[] {
  const warnings = new Set<string>();
  if (/^\s*DELIMITER\b/im.test(sql)) warnings.add('DELIMITER');
  if (/\bCREATE\s+(?:DEFINER\s*=\s*\S+\s+)?(PROCEDURE|FUNCTION|TRIGGER|EVENT)\b/i.test(sql)) warnings.add('routine');
  if (/\bCALL\s+\w+/i.test(sql)) warnings.add('CALL');
  if (/@\w+\s*:=|\bSET\s+@/i.test(sql)) warnings.add('variables');
  if (/\bINTERVAL\s+[\d'-]/i.test(sql)) warnings.add('INTERVAL');
  return [...warnings];
}
