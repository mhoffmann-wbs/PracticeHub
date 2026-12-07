import { CircleCheck, Eye, EyeOff, FileText, Lightbulb, Play, RotateCcw, ShieldCheck, Square } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DEFAULT_TIMEOUT, type WarmupItem, type WarmupKey, type WarmupTaskItem } from '../../content/warmups/model';
import { pythonRunner, RunStopped, RunTimeout, type PyCheckOutcome, type PyRun } from '../../runners';
import { checkSpec, referenceSteps, type PyVerdict } from '../../runners/pythonCore';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { CodeEditor } from '../../ui/CodeEditor';
import { Markdown } from '../../ui/Markdown';
import { ProgressBar } from '../../ui/Progress';
import { ResultTable } from './ResultTable';
import { loadCode, saveCode, type TaskProgress } from './state';
import { SolutionPanel, TaskHeading, taskHeadingId, TaskReport, useShowSolution } from './TaskParts';
import styles from './Warmups.module.css';

// Python warmups (docs/plan/11-warmups-python.md): like a notebook, every task runs in one
// namespace in the worker, after the warmup's setup. Stop, a timeout or a crash replaces the
// worker, so the next run starts Python again and the earlier tasks have to run again.

type Outcome = { kind: 'run'; run: PyRun } | { kind: 'check'; result: PyCheckOutcome } | { kind: 'timeout' } | { kind: 'stopped' } | { kind: 'failed' };

type Status =
  | { state: 'loading'; step: string; loaded?: number; total?: number | null }
  | { state: 'ready'; seconds: number }
  | { state: 'error' };

type Busy = { task: string; kind: 'run' | 'check' } | { task: 'setup' | 'above'; kind: 'run' };

/** The notebook: starting Python, running tasks in its namespace, and what ran since the start. */
function usePythonSession(item: WarmupItem, loadKey: () => Promise<WarmupKey>) {
  const [status, setStatus] = useState<Status>({ state: 'loading', step: 'python' });
  const [setupRun, setSetupRun] = useState<PyRun>();
  const [ran, setRan] = useState<ReadonlySet<string>>(new Set());
  const [outcomes, setOutcomes] = useState<Record<string, Outcome>>({});
  const [busy, setBusy] = useState<Busy>();
  /** The worker generation the namespace lives in; null when it has to start (again). */
  const session = useRef<number | null>(null);
  const timeoutMs = (item.timeout ?? DEFAULT_TIMEOUT.python) * 1000;

  /** Starts Python (if needed) and runs the setup in a fresh namespace, reporting progress through `onStatus`. */
  const boot = useCallback(
    async (onStatus: (status: Status) => void): Promise<PyRun | undefined> => {
      session.current = null;
      const started = performance.now();
      try {
        await pythonRunner.prepare(
          item.packages,
          item.dataset,
          (step) => onStatus({ state: 'loading', step }),
          (loaded, total) => onStatus({ state: 'loading', step: 'data', loaded, total }),
        );
        const setup = await pythonRunner.restart(item.setup ?? '', timeoutMs);
        session.current = pythonRunner.generation;
        onStatus({ state: 'ready', seconds: Math.round((performance.now() - started) / 100) / 10 });
        return setup;
      } catch {
        onStatus({ state: 'error' });
        return undefined;
      }
    },
    [item, timeoutMs],
  );
  const started = (setup: PyRun | undefined) => {
    setSetupRun(setup);
    setRan(new Set());
  };

  useEffect(() => {
    void boot(setStatus).then(started);
  }, [boot]);

  const start = async () => {
    setRan(new Set());
    setStatus({ state: 'loading', step: 'python' });
    started(await boot(setStatus));
  };

  const live = () => session.current !== null && session.current === pythonRunner.generation;

  /** Runs (or checks) one task's code. */
  const execute = async (task: WarmupTaskItem, index: number, code: string, kind: 'run' | 'check'): Promise<Outcome> => {
    if (!live()) await start();
    if (!live()) return { kind: 'failed' };
    const name = `task ${index + 1}`;
    let outcome: Outcome;
    try {
      if (kind === 'check') {
        const key = await loadKey();
        const spec = checkSpec(task, key.tasks[task.id]?.check, () =>
          referenceSteps(item.setup, item.tasks.map((x) => ({ setup: x.setup, solution: key.tasks[x.id]?.solution })), index),
        );
        outcome = spec ? { kind: 'check', result: await pythonRunner.check(code, name, spec, task.setup, timeoutMs) } : { kind: 'run', run: await pythonRunner.run(code, name, task.setup, timeoutMs) };
      } else outcome = { kind: 'run', run: await pythonRunner.run(code, name, task.setup, timeoutMs) };
      setRan((r) => new Set(r).add(task.id));
    } catch (err) {
      // The worker is gone: Python starts again before the next run.
      session.current = null;
      setRan(new Set());
      outcome = err instanceof RunTimeout ? { kind: 'timeout' } : err instanceof RunStopped ? { kind: 'stopped' } : { kind: 'failed' };
    }
    setOutcomes((o) => ({ ...o, [task.id]: outcome }));
    return outcome;
  };

  const guarded = async <T,>(b: Busy, fn: () => Promise<T>): Promise<T | undefined> => {
    if (busy) return undefined;
    setBusy(b);
    try {
      return await fn();
    } finally {
      setBusy(undefined);
    }
  };

  return {
    status,
    setupRun,
    ran,
    outcomes,
    busy,
    timeout: timeoutMs / 1000,
    run: (task: WarmupTaskItem, index: number, code: string, kind: 'run' | 'check') => guarded({ task: task.id, kind }, () => execute(task, index, code, kind)),
    /** Runs the tasks above `index` with the code in their editors, stopping at the first error. */
    runAbove: (index: number) =>
      guarded({ task: 'above', kind: 'run' }, async () => {
        for (const [i, task] of item.tasks.slice(0, index).entries()) {
          const outcome = await execute(task, i, loadCode(item.key, task.id) ?? task.starter, 'run');
          if (outcome.kind !== 'run' || !outcome.run.ok) break;
        }
      }),
    restart: () => guarded({ task: 'setup', kind: 'run' }, start),
    stop: () => pythonRunner.stop(),
  };
}

const mb = (bytes: number) => (bytes / 1e6).toFixed(1);

export interface PythonWarmupProps {
  item: WarmupItem;
  progress: Record<string, TaskProgress | undefined>;
  onProgress: (taskId: string, patch: Partial<TaskProgress>, explicit?: boolean) => void;
  loadKey: () => Promise<WarmupKey>;
}

export function PythonWarmup({ item, progress, onProgress, loadKey }: PythonWarmupProps) {
  const { t } = useTranslation();
  const py = usePythonSession(item, loadKey);
  const { status } = py;
  return (
    <>
      <Card as="section" className={styles.pythonBar} aria-label={t('warmup.python.session')}>
        <div role="status" className={styles.pythonStatus}>
          {status.state === 'loading' && (
            <>
              <span>
                {status.step === 'python'
                  ? t('warmup.python.loading')
                  : status.step === 'data'
                    ? status.total
                      ? t('warmup.python.downloading', { loaded: mb(status.loaded ?? 0), total: mb(status.total) })
                      : t('warmup.python.downloadingUnknown', { loaded: mb(status.loaded ?? 0) })
                    : t('warmup.python.loadingPackage', { name: status.step })}
              </span>
              {status.step === 'data' && status.total ? <ProgressBar value={((status.loaded ?? 0) / status.total) * 100} label={t('warmup.downloadLabel')} /> : null}
              <span className={styles.muted}>{t('warmup.python.firstTime')}</span>
            </>
          )}
          {status.state === 'ready' && <span>{t('warmup.python.ready', { seconds: status.seconds.toLocaleString() })}</span>}
          {status.state === 'error' && <span className={styles.errorText}>{t('warmup.python.loadError')}</span>}
        </div>
        <div className={styles.actions}>
          {py.busy && (
            <Button size="s" icon={<Square size={14} />} onClick={py.stop}>
              {t('warmup.python.stop')}
            </Button>
          )}
          <Button size="s" variant="ghost" icon={<RotateCcw size={14} />} onClick={() => void py.restart()} disabled={!!py.busy || status.state === 'loading'}>
            {status.state === 'error' ? t('catalog.retry') : t('warmup.python.restart')}
          </Button>
        </div>
      </Card>

      {item.dataset && (
        <p className={styles.muted}>
          <FileText size={14} aria-hidden="true" /> {t('warmup.python.files', { title: item.dataset.title })}{' '}
          {(item.dataset.files ?? [`${item.dataset.id}.sqlite`]).map((f) => (
            <code key={f} className={styles.fileName}>
              /data/{f}
            </code>
          ))}
        </p>
      )}

      {item.setup && (
        <details className={styles.setup}>
          <summary>{t('warmup.python.setup')}</summary>
          <CodeEditor value={item.setup} language="python" readOnly label={t('warmup.python.setupLabel')} />
          {py.setupRun && <PyOutput run={py.setupRun} label={t('warmup.python.setupLabel')} />}
        </details>
      )}

      {item.tasks.map((task, i) => (
        <PythonTaskCard
          key={task.id}
          item={item}
          task={task}
          index={i}
          progress={progress[task.id] ?? { solved: false, attempts: 0, viewed: false }}
          onProgress={(patch, explicit) => onProgress(task.id, patch, explicit)}
          loadKey={loadKey}
          session={py}
          // Earlier tasks that haven't run in this session: this one probably builds on them.
          missingAbove={item.tasks.slice(0, i).filter((x) => !py.ran.has(x.id)).length}
        />
      ))}
    </>
  );
}

interface PythonTaskCardProps {
  item: WarmupItem;
  task: WarmupTaskItem;
  index: number;
  progress: TaskProgress;
  onProgress: (patch: Partial<TaskProgress>, explicit?: boolean) => void;
  loadKey: () => Promise<WarmupKey>;
  session: ReturnType<typeof usePythonSession>;
  missingAbove: number;
}

function PythonTaskCard({ item, task, index, progress, onProgress, loadKey, session, missingAbove }: PythonTaskCardProps) {
  const { t } = useTranslation();
  const [code, setCode] = useState(() => loadCode(item.key, task.id) ?? task.starter);
  const [hint, setHint] = useState(false);
  const [solution, setSolution] = useState<{ solution?: string; alternatives: string[] }>();
  const [solutionFailed, setSolutionFailed] = useState(false);
  const reveal = useShowSolution(task, progress, onProgress, loadKey);
  const outcome = session.outcomes[task.id];
  const busy = session.busy;
  const mine = busy?.task === task.id ? busy.kind : undefined;
  const ready = session.status.state !== 'error';

  useEffect(() => {
    saveCode(item.key, task.id, code);
  }, [item.key, task.id, code]);

  const run = () => void session.run(task, index, code, 'run');
  const check = async () => {
    const result = await session.run(task, index, code, 'check');
    if (result?.kind !== 'check') return;
    const passed = result.result.verdict?.ok === true;
    onProgress({ attempts: progress.attempts + 1, ...(passed ? { solved: true } : {}) }, passed);
  };

  const showSolution = async () => {
    try {
      const shown = await reveal();
      if (shown) setSolution(shown);
    } catch {
      setSolutionFailed(true);
    }
  };

  const result = outcome?.kind === 'run' ? outcome.run : outcome?.kind === 'check' ? outcome.result.run : undefined;

  return (
    <Card as="section" className={styles.task} aria-labelledby={taskHeadingId(task)}>
      <TaskHeading task={task} index={index} progress={progress} />
      {task.prompt && <Markdown source={task.prompt} />}

      {missingAbove > 0 && session.status.state === 'ready' && (
        <div className={styles.notice}>
          {t('warmup.python.missingAbove', { count: missingAbove })}{' '}
          <Button size="s" icon={<Play size={14} />} onClick={() => void session.runAbove(index)} disabled={!!busy}>
            {busy?.task === 'above' ? t('warmup.running') : t('warmup.python.runAbove')}
          </Button>
        </div>
      )}

      <CodeEditor value={code} onChange={setCode} onRun={run} language="python" label={t('warmup.python.editorLabel', { n: index + 1 })} placeholder={t('warmup.python.placeholder')} />

      <div className={styles.actions}>
        <Button variant="primary" icon={<Play size={16} />} onClick={run} disabled={!!busy || !ready || !code.trim()}>
          {mine === 'run' ? t('warmup.running') : t('warmup.run')}
        </Button>
        {task.check !== 'none' && (
          <Button icon={<ShieldCheck size={16} />} onClick={() => void check()} disabled={!!busy || !ready || !code.trim()}>
            {mine === 'check' ? t('warmup.checking') : t('warmup.check')}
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
        {outcome?.kind === 'timeout' && <p className={styles.error}>{t('warmup.python.timeout', { seconds: session.timeout })}</p>}
        {outcome?.kind === 'stopped' && <p className={styles.error}>{t('warmup.python.stopped')}</p>}
        {(outcome?.kind === 'failed' || solutionFailed) && <p className={styles.error}>{t('warmup.failed')}</p>}
        {outcome?.kind === 'check' && outcome.result.verdict && <PyVerdictView verdict={outcome.result.verdict} />}
        {outcome?.kind === 'check' && outcome.result.solutionError && <p className={styles.error}>{t('warmup.solutionBroken')}</p>}
        {result && <PyOutput run={result} label={t('warmup.resultLabel', { n: index + 1 })} />}
      </div>

      {solution && <SolutionPanel solution={solution} language="python" onUse={setCode} />}
      <TaskReport contentKey={item.key} task={task} />
    </Card>
  );
}

/** What a run printed, its error, the last expression's value and its figures. */
export function PyOutput({ run, label }: { run: PyRun; label: string }) {
  const { t } = useTranslation();
  return (
    <div className={styles.pyOutput}>
      {run.output && <pre className={styles.stdout}>{run.output}</pre>}
      {!run.ok && run.error && (
        <pre className={styles.traceback} role="alert">
          {run.error}
        </pre>
      )}
      {run.value?.kind === 'text' && <pre className={styles.stdout}>{run.value.text}</pre>}
      {run.value?.kind === 'table' && (
        <>
          <ResultTable columns={run.value.columns} rows={run.value.rows} label={label} bare />
          <p className={styles.muted}>{t('warmup.python.shape', { rows: run.value.rowCount, columns: run.value.columnCount, shown: run.value.rows.length })}</p>
        </>
      )}
      {run.figures.map((png, i) => (
        <img key={i} className={styles.figure} src={`data:image/png;base64,${png}`} alt={t('warmup.python.figure', { n: i + 1, label })} />
      ))}
      {run.ok && !run.output && !run.value && !run.figures.length && <p className={styles.muted}>{t('warmup.python.noOutput', { ms: run.ms })}</p>}
    </div>
  );
}

function PyVerdictView({ verdict }: { verdict: PyVerdict }) {
  const { t } = useTranslation();
  if (verdict.ok) {
    return (
      <p className={styles.correct} role="status">
        <CircleCheck size={20} aria-hidden="true" /> {t('warmup.python.correct')}
      </p>
    );
  }
  let text: string;
  let detail: string | undefined;
  if (verdict.reason === 'missing') text = t('warmup.python.missing', { name: verdict.name });
  else if (verdict.reason === 'type' || verdict.reason === 'shape') {
    text = t(verdict.reason === 'type' ? 'warmup.python.type' : 'warmup.python.shapeDiffers', { name: verdict.name, expected: verdict.expected, actual: verdict.actual });
  }
  else if (verdict.reason === 'value') [text, detail] = [t('warmup.python.value', { name: verdict.name }), verdict.detail];
  else if (verdict.reason === 'output') [text, detail] = [t('warmup.python.output', { line: verdict.line }), t('warmup.python.outputLines', { expected: verdict.expected, actual: verdict.actual })];
  else if (verdict.reason === 'assert') text = verdict.detail || t('warmup.python.assert');
  else [text, detail] = [t('warmup.python.checkError'), verdict.detail];
  return (
    <div className={styles.wrong} role="status">
      <p>
        <strong>{t('warmup.notYet')}</strong> {text}
      </p>
      {detail && <pre className={styles.stdout}>{detail}</pre>}
    </div>
  );
}
