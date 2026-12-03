import { useCallback, useEffect, useRef, useState } from 'react';
import { useCatalog } from '../../catalog/useCatalog';
import type { Live } from '../../data/live';
import { checksVersion, needsRun, type SubmissionChecks, type TaskChecks } from '../../data/taskCheckModel';
import type { Submission, Task } from '../../data/taskModel';
import { loadFiles, saveCheckResults, useCheckResults, useTaskChecks } from '../../data/tasks';
import { runChecks } from './runChecks';

export interface AutoChecks {
  checks: Live<TaskChecks | null>;
  results: Live<Record<string, SubmissionChecks>>;
  /** The submission whose checks are running. */
  running: string | undefined;
  /** Submissions still waiting for their checks (owners' browsers run them). */
  pending: number;
  /** Runs one submission's checks again (owners). */
  rerun: (subId: string) => void;
}

/**
 * A task's checks and results. In an owner's browser (`run`), submissions without results for
 * their round, submission time and the current checks run one after another; each submission is
 * tried once per visit, so a failing save doesn't loop.
 */
export function useAutoChecks(task: Task, subs: readonly Submission[] | undefined, run: boolean): AutoChecks {
  const checks = useTaskChecks(task);
  const results = useCheckResults(task);
  const catalog = useCatalog();
  const [running, setRunning] = useState<string>();
  const [forced, setForced] = useState<readonly string[]>([]);
  const [tried, setTried] = useState<readonly string[]>([]);
  const busy = useRef(false);

  const spec = checks.status === 'ready' ? checks.data : null;
  const version = spec ? checksVersion(spec) : '';
  const known = results.status === 'ready' ? results.data : undefined;
  const waiting = spec && known && subs ? subs.filter((s) => forced.includes(s.id) || (needsRun(s, known[s.id], version) && !tried.includes(`${s.id}/${s.round}/${s.submittedAt}/${version}`))) : [];

  useEffect(() => {
    const next = waiting[0];
    if (!run || !spec || !next || busy.current || catalog.status !== 'ready') return;
    busy.current = true;
    const key = `${next.id}/${next.round}/${next.submittedAt}/${version}`;
    const dataset = spec.dataset ? (catalog.catalog.datasets.find((d) => d.id === spec.dataset) ?? null) : null;
    void (async () => {
      setTried((list) => [...list, key]);
      setRunning(next.id);
      try {
        const files = await loadFiles(next, next.round);
        await saveCheckResults(task, next.id, await runChecks(spec, dataset, next, files, version));
      } catch {
        // Saving failed (offline?): the next visit tries again.
      } finally {
        busy.current = false;
        setForced((f) => f.filter((id) => id !== next.id));
        setRunning(undefined);
      }
    })();
  });

  const rerun = useCallback((subId: string) => setForced((f) => (f.includes(subId) ? f : [...f, subId])), []);
  return { checks, results, running, pending: waiting.length, rerun };
}
