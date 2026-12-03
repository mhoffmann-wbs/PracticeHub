import { splitStatements } from '../../content/sql/mysql';
import type { DatasetRef } from '../../content/warmups/model';
import { codeOf, type CheckResult, type SubmissionChecks, type TaskChecks } from '../../data/taskCheckModel';
import type { NamedFile } from '../../data/taskFiles';
import type { Submission } from '../../data/taskModel';
import { pythonRunner, RunTimeout, sqlRunner } from '../../runners';

// Runs a task's automatic checks (step 36) on one submission, in the reviewing instructor's
// browser: Python in a fresh Pyodide namespace with the dataset's files under /data/, SQL against
// the dataset in sql.js. The checks never reach students.

const CHECK_TIMEOUT_MS = 30_000;

export async function runChecks(checks: TaskChecks, dataset: DatasetRef | null, sub: Pick<Submission, 'round' | 'submittedAt' | 'text'>, files: readonly NamedFile[], version: string): Promise<SubmissionChecks> {
  const base = { round: sub.round, submittedAt: sub.submittedAt ?? 0, version };
  const code = codeOf(checks.language, files, sub.text);
  if (code === undefined) return { ...base, results: [], problem: 'noCode' };
  try {
    return { ...base, ...(checks.language === 'python' ? await runPython(checks, dataset, code) : await runSql(checks, dataset, code)) };
  } catch (err) {
    if (err instanceof RunTimeout) return { ...base, results: [], problem: 'timeout' };
    return { ...base, results: [], problem: 'failed', problemDetail: err instanceof Error ? err.message.slice(0, 500) : undefined };
  }
}

async function runPython(checks: Extract<TaskChecks, { language: 'python' }>, dataset: DatasetRef | null, code: string): Promise<Pick<SubmissionChecks, 'results' | 'problem' | 'problemDetail'>> {
  await pythonRunner.prepare(checks.packages, dataset);
  await pythonRunner.restart('', CHECK_TIMEOUT_MS);
  const run = await pythonRunner.run(code, 'submission', undefined, CHECK_TIMEOUT_MS);
  if (!run.ok) return { results: [], problem: 'codeError', problemDetail: (run.error ?? run.output).slice(-1500) };
  const results: CheckResult[] = [];
  for (const check of checks.checks) {
    const outcome = await pythonRunner.check('', check.title || check.id, { kind: 'assert', code: check.code }, undefined, CHECK_TIMEOUT_MS);
    const verdict = outcome.verdict;
    if (!outcome.run.ok) results.push({ id: check.id, ok: false, reason: 'error', detail: (outcome.run.error ?? '').slice(-1000) });
    else if (!verdict || verdict.ok) results.push({ id: check.id, ok: true, reason: 'passed' });
    else if (verdict.reason === 'assert') results.push({ id: check.id, ok: false, reason: 'assert', detail: verdict.detail.slice(0, 1000) });
    else results.push({ id: check.id, ok: false, reason: 'error', detail: 'detail' in verdict ? String(verdict.detail).slice(0, 1000) : verdict.reason });
  }
  return { results };
}

async function runSql(checks: Extract<TaskChecks, { language: 'sql' }>, dataset: DatasetRef | null, code: string): Promise<Pick<SubmissionChecks, 'results'>> {
  await sqlRunner.prepare(dataset);
  const statements = splitStatements(code)
    .map((s) => s.trim())
    .filter(Boolean);
  const results: CheckResult[] = [];
  for (const check of checks.checks) {
    const statement = statements[check.statement - 1];
    if (!statement) {
      results.push({ id: check.id, ok: false, reason: 'noStatement', expected: check.statement, actual: statements.length });
      continue;
    }
    const outcome = await sqlRunner.check(dataset, '', statement, check.solution, { ordered: check.ordered, columns: check.byName ? 'names' : 'positions' }, CHECK_TIMEOUT_MS);
    if (!outcome.ok) results.push({ id: check.id, ok: false, reason: outcome.whose === 'solution' ? 'solutionError' : 'error', detail: outcome.error.slice(0, 1000) });
    else if (outcome.verdict.ok) results.push({ id: check.id, ok: true, reason: 'passed' });
    else if (outcome.verdict.reason === 'columns') results.push({ id: check.id, ok: false, reason: 'columns', expected: outcome.verdict.expected, actual: outcome.verdict.actual });
    else results.push({ id: check.id, ok: false, reason: 'rows', expected: outcome.verdict.expectedRows, actual: outcome.verdict.actualRows });
  }
  return { results };
}
