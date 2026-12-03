import type { NamedFile } from './taskFiles';
import { canonicalExtension, type Submission } from './taskModel';

// Automatic checks on assignment submissions (step 36): Python asserts or SQL queries compared with
// a solution, run in the reviewing instructor's browser. Instructors only: the checks live in
// tasks/{id}/private/checks, the results in tasks/{id}/private/checkResults. Pure.

export const CHECK_LANGUAGES = ['python', 'sql'] as const;
export type CheckLanguage = (typeof CHECK_LANGUAGES)[number];

export const MAX_CHECKS = 20;
export const MAX_CHECK_CODE = 5_000;

export interface PythonCheck {
  id: string;
  title: string;
  /** Asserts run after the student's code, in a copy of its namespace. */
  code: string;
}

export interface SqlCheck {
  id: string;
  title: string;
  /** Which statement of the student's SQL (1-based) answers this check. */
  statement: number;
  /** The reference query; the student's result must match its result. */
  solution: string;
  ordered: boolean;
  /** Match columns by name instead of position. */
  byName: boolean;
}

export type TaskChecks =
  | { language: 'python'; dataset: string | null; packages: string[]; checks: PythonCheck[] }
  | { language: 'sql'; dataset: string | null; checks: SqlCheck[] };

/** Why a check failed (or `passed`); the UI words it, `detail` holds the raw text (an error, the failing assert). */
export type CheckReason = 'passed' | 'assert' | 'error' | 'columns' | 'rows' | 'noStatement' | 'solutionError';

export interface CheckResult {
  id: string;
  ok: boolean;
  reason: CheckReason;
  detail?: string;
  expected?: number;
  actual?: number;
}

/** A submission's results, for the round and version of the submission and checks they were made with. */
export interface SubmissionChecks {
  round: number;
  submittedAt: number;
  /** checksVersion of the checks that ran. */
  version: string;
  results: CheckResult[];
  /** The whole run failed: no code found, the student's code crashed, a timeout... */
  problem?: 'noCode' | 'codeError' | 'timeout' | 'failed';
  problemDetail?: string;
}

/** Changes whenever the checks change, so results made with older checks run again. */
export function checksVersion(checks: TaskChecks): string {
  const text = JSON.stringify(checks);
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

/** Whether a submission's checks must (re)run: handed in, and no results for this round, version and submission time. */
export function needsRun(sub: Pick<Submission, 'round' | 'submittedAt'>, results: SubmissionChecks | undefined, version: string): boolean {
  if (sub.submittedAt === null) return false;
  return !results || results.round !== sub.round || results.version !== version || results.submittedAt !== sub.submittedAt;
}

const decode = (f: NamedFile) => new TextDecoder().decode(f.bytes);

/** Fenced code blocks of one language in Markdown text. */
export function codeBlocks(text: string, language: CheckLanguage): string[] {
  const out: string[] = [];
  const pattern = /^```[ \t]*([\w+-]*)[^\n]*\n([\s\S]*?)^```[ \t]*$/gm;
  for (const m of text.matchAll(pattern)) {
    const lang = (m[1] ?? '').toLowerCase();
    if (lang === language || (language === 'python' && (lang === 'py' || lang === 'python3'))) out.push(m[2] ?? '');
  }
  return out;
}

/** A notebook's code cells, without IPython magics and shell lines (they don't run outside Jupyter). */
export function notebookCode(text: string): string | undefined {
  try {
    const nb = JSON.parse(text) as { cells?: { cell_type?: unknown; source?: unknown }[] };
    if (!Array.isArray(nb.cells)) return undefined;
    return nb.cells
      .filter((c) => c.cell_type === 'code')
      .map((c) => (Array.isArray(c.source) ? c.source.join('') : typeof c.source === 'string' ? c.source : ''))
      .map((src) =>
        src
          .split('\n')
          .filter((line) => !/^\s*[%!]/.test(line))
          .join('\n'),
      )
      .join('\n\n');
  } catch {
    return undefined;
  }
}

/**
 * The code to check: Python from the .py files (by name), else the first notebook's code cells,
 * else ```python blocks in the text; SQL from the .sql files, else ```sql blocks.
 */
export function codeOf(language: CheckLanguage, files: readonly NamedFile[], text: string): string | undefined {
  const sorted = [...files].sort((a, b) => a.name.localeCompare(b.name));
  if (language === 'python') {
    const py = sorted.filter((f) => canonicalExtension(f.name) === '.py');
    if (py.length) return py.map(decode).join('\n\n');
    const nb = sorted.find((f) => canonicalExtension(f.name) === '.ipynb');
    const cells = nb && notebookCode(decode(nb));
    if (cells !== undefined) return cells;
  } else {
    const sql = sorted.filter((f) => canonicalExtension(f.name) === '.sql');
    if (sql.length) return sql.map(decode).join('\n;\n');
  }
  const blocks = codeBlocks(text, language);
  return blocks.length ? blocks.join(language === 'sql' ? '\n;\n' : '\n\n') : undefined;
}

/** Passed checks out of all. */
export const tally = (r: SubmissionChecks) => ({ passed: r.results.filter((x) => x.ok).length, total: r.results.length });

export function newCheckId(existing: readonly { id: string }[]): string {
  let n = existing.length + 1;
  while (existing.some((c) => c.id === `c${n}`)) n++;
  return `c${n}`;
}
