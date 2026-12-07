import { CircleCheck, Eye, EyeOff, Lightbulb, Play, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Verdict } from '../../content/sql/compare';
import { mysqlWarnings } from '../../content/sql/mysql';
import { DEFAULT_TIMEOUT, type WarmupItem, type WarmupKey, type WarmupTaskItem } from '../../content/warmups/model';
import { RunTimeout, sqlRunner, type RunOutcome } from '../../runners';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { CodeEditor } from '../../ui/CodeEditor';
import { Markdown } from '../../ui/Markdown';
import { ResultTable } from './ResultTable';
import { loadCode, saveCode, type TaskProgress } from './state';
import { SolutionPanel, TaskHeading, taskHeadingId, TaskReport, useShowSolution } from './TaskParts';
import styles from './Warmups.module.css';

type Outcome =
  | { kind: 'run'; run: RunOutcome }
  | { kind: 'check'; run: RunOutcome; verdict?: Verdict; solutionError?: string }
  | { kind: 'timeout' }
  | { kind: 'failed' };

export interface TaskCardProps {
  item: WarmupItem;
  task: WarmupTaskItem;
  index: number;
  schema?: Record<string, readonly string[]>;
  progress: TaskProgress;
  onProgress: (patch: Partial<TaskProgress>, explicit?: boolean) => void;
  loadKey: () => Promise<WarmupKey>;
}

/** One task: the question, an editor, Run and Check, hint and solution. */
export function TaskCard({ item, task, index, schema, progress, onProgress, loadKey }: TaskCardProps) {
  const { t } = useTranslation();
  const [code, setCode] = useState(() => loadCode(item.key, task.id) ?? task.starter);
  const [busy, setBusy] = useState<'run' | 'check'>();
  const [outcome, setOutcome] = useState<Outcome>();
  const [hint, setHint] = useState(false);
  const [solution, setSolution] = useState<{ solution?: string; alternatives: string[] }>();
  const setup = [item.setup, task.setup].filter(Boolean).join(';\n');
  const warnings = mysqlWarnings(code);
  const timeout = item.timeout ?? DEFAULT_TIMEOUT.sql;
  const reveal = useShowSolution(task, progress, onProgress, loadKey);

  // Saved with every change (a small local write), so closing the tab right after typing loses nothing.
  useEffect(() => {
    saveCode(item.key, task.id, code);
  }, [item.key, task.id, code]);

  const guard = async (kind: 'run' | 'check', fn: () => Promise<Outcome>) => {
    if (busy || !code.trim()) return;
    setBusy(kind);
    try {
      setOutcome(await fn());
    } catch (err) {
      setOutcome(err instanceof RunTimeout ? { kind: 'timeout' } : { kind: 'failed' });
    } finally {
      setBusy(undefined);
    }
  };

  const run = () => guard('run', async () => ({ kind: 'run', run: await sqlRunner.run(item.dataset, setup, code, undefined, timeout * 1000) }));

  const check = () =>
    guard('check', async () => {
      const key = await loadKey();
      const reference = key.tasks[task.id]?.solution ?? '';
      const result = await sqlRunner.run(item.dataset, setup, code, undefined, timeout * 1000);
      if (!result.ok) {
        onProgress({ attempts: progress.attempts + 1 });
        return { kind: 'check', run: result };
      }
      const checked = await sqlRunner.check(item.dataset, setup, code, reference, {
        ordered: task.check === 'result-ordered',
        tolerance: task.tolerance,
        columns: task.columns,
      }, timeout * 1000);
      const verdict = checked.ok ? checked.verdict : undefined;
      onProgress({ attempts: progress.attempts + 1, ...(verdict?.ok ? { solved: true } : {}) }, verdict?.ok);
      return { kind: 'check', run: result, verdict, solutionError: checked.ok ? undefined : checked.error };
    });

  const showSolution = async () => {
    try {
      const shown = await reveal();
      if (shown) setSolution(shown);
    } catch {
      setOutcome({ kind: 'failed' });
    }
  };

  const result = outcome && (outcome.kind === 'run' || outcome.kind === 'check') ? outcome.run : undefined;

  return (
    <Card as="section" className={styles.task} aria-labelledby={taskHeadingId(task)}>
      <TaskHeading task={task} index={index} progress={progress} />
      {task.prompt && <Markdown source={task.prompt} />}

      <CodeEditor value={code} onChange={setCode} onRun={() => void run()} schema={schema} label={t('warmup.editorLabel', { n: index + 1 })} placeholder={t('warmup.placeholder')} />
      {warnings.length > 0 && <p className={styles.warning}>{t('warmup.mysqlOnly', { what: warnings.map((w) => t(`warmup.unsupported.${w}`)).join(', ') })}</p>}

      <div className={styles.actions}>
        <Button variant="primary" icon={<Play size={16} />} onClick={() => void run()} disabled={!!busy || !code.trim()}>
          {busy === 'run' ? t('warmup.running') : t('warmup.run')}
        </Button>
        {task.check !== 'none' && (
          <Button icon={<ShieldCheck size={16} />} onClick={() => void check()} disabled={!!busy || !code.trim()}>
            {busy === 'check' ? t('warmup.checking') : t('warmup.check')}
          </Button>
        )}
        {task.check === 'none' && (
          <Button icon={<CircleCheck size={16} />} aria-pressed={progress.solved} onClick={() => onProgress({ solved: !progress.solved }, true)}>
            {progress.solved ? t('warmup.done') : t('warmup.markDone')}
          </Button>
        )}
        {task.hint && (
          <Button variant="ghost" icon={<Lightbulb size={16} />} aria-expanded={hint} onClick={() => setHint((h) => !h)}>
            {t('warmup.hint')}
          </Button>
        )}
        {task.hasSolution && (
          <Button variant="ghost" icon={solution ? <EyeOff size={16} /> : <Eye size={16} />} aria-expanded={!!solution} onClick={() => (solution ? setSolution(undefined) : void showSolution())}>
            {solution ? t('warmup.hideSolution') : t('warmup.showSolution')}
          </Button>
        )}
        <span className={styles.keys}>{t('warmup.runKeys')}</span>
      </div>

      {hint && task.hint && (
        <div className={styles.hint}>
          <Markdown source={task.hint} />
        </div>
      )}

      <div aria-live="polite">
        {outcome?.kind === 'timeout' && <p className={styles.error}>{t('warmup.timeout', { seconds: timeout })}</p>}
        {outcome?.kind === 'failed' && <p className={styles.error}>{t('warmup.failed')}</p>}
        {outcome?.kind === 'check' && outcome.verdict && <VerdictView verdict={outcome.verdict} />}
        {outcome?.kind === 'check' && outcome.solutionError && <p className={styles.error}>{t('warmup.solutionBroken')}</p>}
        {result && !result.ok && (
          <div className={styles.error} role="alert">
            <p>
              <strong>{t('warmup.error')}</strong> <code>{result.error}</code>
            </p>
            {result.hint && <p>{t(`warmup.errorHint.${result.hint}`)}</p>}
          </div>
        )}
        {result?.ok && result.columns && <ResultTable columns={result.columns} rows={result.rows} rowCount={result.rowCount} ms={result.ms} label={t('warmup.resultLabel', { n: index + 1 })} />}
        {result?.ok && !result.columns && <p className={styles.muted}>{t('warmup.noRows')}</p>}
      </div>

      {solution && <SolutionPanel solution={solution} language="sql" onUse={setCode} />}
      <TaskReport contentKey={item.key} task={task} />
    </Card>
  );
}

function VerdictView({ verdict }: { verdict: Verdict }) {
  const { t } = useTranslation();
  if (verdict.ok) {
    return (
      <p className={styles.correct} role="status">
        <CircleCheck size={20} aria-hidden="true" /> {t('warmup.correct')}
      </p>
    );
  }
  if (verdict.reason === 'columns') {
    return (
      <div className={styles.wrong} role="status">
        <p>
          <strong>{t('warmup.notYet')}</strong> {t('warmup.columnsDiffer', { expected: verdict.expected, actual: verdict.actual })}
          {verdict.missingNames && ` ${t('warmup.missingColumns', { names: verdict.missingNames.join(', ') })}`}
        </p>
      </div>
    );
  }
  const columns = (verdict.missing[0] ?? verdict.extra[0] ?? []).map((_, i) => `#${i + 1}`);
  return (
    <div className={styles.wrong} role="status">
      <p>
        <strong>{t('warmup.notYet')}</strong>{' '}
        {verdict.firstDifference !== undefined
          ? t('warmup.orderDiffers', { row: verdict.firstDifference + 1 })
          : verdict.expectedRows !== verdict.actualRows
            ? t('warmup.rowCountDiffers', { expected: verdict.expectedRows, actual: verdict.actualRows })
            : t('warmup.rowsDiffer')}
      </p>
      {verdict.missing.length > 0 && verdict.firstDifference === undefined && (
        <>
          <p className={styles.muted}>{t('warmup.missingRows')}</p>
          <ResultTable columns={columns} rows={verdict.missing} label={t('warmup.missingRows')} bare />
        </>
      )}
      {verdict.extra.length > 0 && verdict.firstDifference === undefined && (
        <>
          <p className={styles.muted}>{t('warmup.extraRows')}</p>
          <ResultTable columns={columns} rows={verdict.extra} label={t('warmup.extraRows')} bare />
        </>
      )}
    </div>
  );
}
