import { ArrowLeft, ArrowRight, Database, ExternalLink, Pencil, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';
import { InstructorOnly } from '../../app/RequireInstructor';
import { usePageTitle } from '../../app/usePageTitle';
import { CatalogItem } from '../../catalog/CatalogItem';
import { useContentItem, useVocabulary } from '../../catalog/useCatalog';
import type { Catalog, CatalogEntry } from '../../content/schema';
import { warmupItemSchema, type DatasetRef, type WarmupItem } from '../../content/warmups/model';
import { XP } from '../../data/gameModel';
import { useActiveTime, useCachedDetails, useItemProgress } from '../../data/progress';
import { repoUrl, REPO } from '../../publish/config';
import { DeleteItemButton } from '../../publish/DeleteItemButton';
import { sqlRunner, type RunOutcome, type SqlTableInfo } from '../../runners';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { useConfirm } from '../../ui/Confirm';
import { Markdown } from '../../ui/Markdown';
import { ProgressBar } from '../../ui/Progress';
import { Skeleton } from '../../ui/Skeleton';
import { Tag } from '../../ui/Tag';
import { ItemSharing } from '../batches/ItemSharing';
import { QuizHeader } from '../quizzes/QuizHeader';
import { ItemReportButton } from '../reports/ReportButton';
import { PythonWarmup } from './PythonWarmup';
import { ResultTable } from './ResultTable';
import { SchemaDiagramToggle } from './SchemaDiagram';
import { clearCode, taskProgressSchema, warmupKeyLoader, type TaskProgress } from './state';
import { TaskCard } from './TaskCard';
import styles from './Warmups.module.css';

export function WarmupPage() {
  const { id } = useParams();
  return <CatalogItem type="warmup" id={id}>{(catalog, entry) => <WarmupView key={entry.key} catalog={catalog} entry={entry} />}</CatalogItem>;
}

function WarmupView({ catalog, entry }: { catalog: Catalog; entry: CatalogEntry }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  usePageTitle(entry.title);
  const vocab = useVocabulary(catalog);
  const item = useContentItem(catalog, entry, warmupItemSchema);
  const header = (
    <QuizHeader
      title={entry.title}
      description={entry.description}
      backTo="/warmups"
      backLabel={t('warmup.back')}
      tags={
        <>
          {entry.courses.map((c) => (
            <Tag key={c} color={`var(--course-${c}, var(--muted))`}>
              {vocab.courseName(c)}
            </Tag>
          ))}
          {entry.topics.map((topic) => (
            <Tag key={topic}>{vocab.topicName(topic)}</Tag>
          ))}
          {entry.set && <Tag color="var(--accent)">{vocab.setName(entry.set)}</Tag>}
        </>
      }
      actions={
        <>
          <InstructorOnly>
            <Button size="s" icon={<Pencil size={16} />} onClick={() => navigate(`/warmups/${entry.id}/edit`)}>
              {t('quiz.edit')}
            </Button>
            <DeleteItemButton catalog={catalog} entry={entry} />
            {entry.source && (
              <a className={styles.githubLink} href={repoUrl(`/blob/${REPO.base}/content/${entry.source}`)} target="_blank" rel="noopener noreferrer">
                <ExternalLink size={14} aria-hidden="true" /> {t('publish.onGitHub')}
              </a>
            )}
          </InstructorOnly>
          <ItemReportButton entry={entry} />
        </>
      }
      extra={
        <>
          <SeriesNav catalog={catalog} entry={entry} />
          <InstructorOnly>
            <ItemSharing catalog={catalog} entry={entry} />
          </InstructorOnly>
        </>
      }
    />
  );
  return (
    <>
      {header}
      {item.status === 'loading' && <Skeleton lines={6} />}
      {item.status === 'error' && (
        <p role="alert">
          {t('warmup.loadError')} <Button size="s" onClick={item.retry}>{t('catalog.retry')}</Button>
        </p>
      )}
      {item.status === 'ready' && <WarmupBody item={item.item} version={catalog.version} />}
    </>
  );
}

/** "Part 2 of 3" with links to the neighbours in the series. */
function SeriesNav({ catalog, entry }: { catalog: Catalog; entry: CatalogEntry }) {
  const { t } = useTranslation();
  if (!entry.series) return null;
  const series = catalog.entries.filter((e) => e.type === 'warmup' && e.series === entry.series).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const at = series.findIndex((e) => e.key === entry.key);
  const prev = series[at - 1];
  const next = series[at + 1];
  return (
    <nav className={styles.series} aria-label={t('warmup.series')}>
      {prev && (
        <Link to={`/warmups/${prev.id}`}>
          <ArrowLeft size={14} aria-hidden="true" /> {prev.title}
        </Link>
      )}
      <span className={styles.muted}>{t('warmup.part', { n: at + 1, total: series.length })}</span>
      {next && (
        <Link to={`/warmups/${next.id}`}>
          {next.title} <ArrowRight size={14} aria-hidden="true" />
        </Link>
      )}
    </nav>
  );
}

type DatasetState = { status: 'loading'; loaded: number; total: number | null } | { status: 'ready'; tables: SqlTableInfo[] } | { status: 'error' };

/** Downloads the dataset (or takes it from the browser's cache) and reads its tables. */
function useDataset(ref: DatasetRef | null): [DatasetState, () => void] {
  const [state, setState] = useState<DatasetState>({ status: 'loading', loaded: 0, total: null });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let cancelled = false;
    sqlRunner
      .prepare(ref, (loaded, total) => !cancelled && setState({ status: 'loading', loaded, total }))
      .then(() => sqlRunner.describe(ref))
      .then(
        (tables) => !cancelled && setState({ status: 'ready', tables }),
        () => !cancelled && setState({ status: 'error' }),
      );
    return () => {
      cancelled = true;
    };
  }, [ref, attempt]);
  return [state, () => setAttempt((n) => n + 1)];
}

const solvedIn = (tasks: WarmupItem['tasks'], values: Record<string, TaskProgress | undefined>) => tasks.filter((task) => values[task.id]?.solved).length;

function WarmupBody({ item, version }: { item: WarmupItem; version: string }) {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const { record, report, flush } = useItemProgress(item.key, 'warmup');
  // Bumped when the student starts over, so the task cards start again from the starters.
  const [round, setRound] = useState(0);
  useActiveTime((seconds) => report({ addTimeSec: seconds }));
  const stored = useCachedDetails(item.key, taskProgressSchema);
  const progress = stored.values;
  const loadKey = useMemo(() => warmupKeyLoader(item.id, version), [item.id, version]);
  // Bonus tasks don't count towards 100 %.
  const required = item.tasks.filter((task) => !task.bonus);
  const bonus = item.tasks.filter((task) => task.bonus);

  const update = useCallback(
    (taskId: string, patch: Partial<TaskProgress>, explicit = false) => {
      const before = progress[taskId];
      const next = stored.save(taskId, { solved: false, attempts: 0, viewed: false, ...before, ...patch });
      const done = solvedIn(required, { ...progress, [taskId]: next });
      // Running a check is practice; solving a task for the first time earns XP.
      const game = next.solved && !before?.solved ? { xp: XP.task } : next.attempts > (before?.attempts ?? 0) ? { practice: true } : undefined;
      report({ details: { [taskId]: next }, percent: required.length ? Math.round((done / required.length) * 100) : 100, completed: done === required.length, ...(game ? { game } : {}) });
      if (explicit) flush();
    },
    [progress, stored, required, report, flush],
  );

  // Started and not finished (what "Continue" on Today lists): the student may start over.
  const started = !record?.completed && ((record?.percent ?? 0) > 0 || item.tasks.some((task) => progress[task.id]?.solved));
  /** Code back to the starters, no task solved, 0 %: the warmup leaves "Continue". Checks and viewed solutions stay recorded. */
  const startOver = async () => {
    if (!(await confirm(t('warmup.startOverConfirm'), { confirmLabel: t('warmup.startOver'), danger: true }))) return;
    const details = Object.fromEntries(
      Object.entries(progress)
        .filter(([, p]) => p?.solved)
        .map(([id, p]) => [id, stored.save(id, { ...p!, solved: false })]),
    );
    clearCode(item.key);
    report({ percent: 0, details });
    flush();
    setRound((n) => n + 1);
  };

  return (
    <>
      {item.intro && <Markdown source={item.intro} />}
      <div className={styles.solvedBar}>
        <p className={styles.muted}>
          {t('warmup.solvedCount', { solved: solvedIn(required, progress), total: required.length })}
          {bonus.length > 0 && ` ${t('warmup.bonusCount', { solved: solvedIn(bonus, progress), total: bonus.length })}`}
        </p>
        {started && (
          <Button size="s" variant="ghost" icon={<RotateCcw size={16} />} onClick={() => void startOver()}>
            {t('warmup.startOver')}
          </Button>
        )}
      </div>
      {!stored.loaded ? (
        <Skeleton lines={6} />
      ) : item.language === 'python' ? (
        <PythonWarmup key={round} item={item} progress={progress} onProgress={update} loadKey={loadKey} />
      ) : (
        <SqlTasks key={round} item={item} progress={progress} onProgress={update} loadKey={loadKey} />
      )}
    </>
  );
}

export function SqlTasks({ item, progress, onProgress, loadKey }: Parameters<typeof PythonWarmup>[0]) {
  const [dataset, retry] = useDataset(item.dataset);
  const schema = useMemo(() => (dataset.status === 'ready' ? Object.fromEntries(dataset.tables.map((tb) => [tb.name, tb.columns])) : undefined), [dataset]);
  return (
    <>
      {item.dataset && <DatasetPanel dataset={item.dataset} state={dataset} onRetry={retry} />}
      {item.tasks.map((task, i) => (
        <TaskCard
          key={task.id}
          item={item}
          task={task}
          index={i}
          schema={schema}
          progress={progress[task.id] ?? { solved: false, attempts: 0, viewed: false }}
          onProgress={(patch, explicit) => onProgress(task.id, patch, explicit)}
          loadKey={loadKey}
        />
      ))}
    </>
  );
}

const mb = (bytes: number) => (bytes / 1e6).toFixed(1);

function DatasetPanel({ dataset, state, onRetry }: { dataset: DatasetRef; state: DatasetState; onRetry: () => void }) {
  const { t, i18n } = useTranslation();
  const [preview, setPreview] = useState<{ table: string; result: RunOutcome }>();
  return (
    <Card as="section" className={styles.dataset} aria-labelledby="dataset-title">
      <h2 id="dataset-title" className={styles.datasetTitle}>
        <Database size={18} aria-hidden="true" /> {dataset.title}
      </h2>
      {state.status === 'loading' && (
        <div role="status">
          <p className={styles.muted}>
            {state.loaded === 0 ? t('warmup.preparing') : state.total ? t('warmup.downloading', { loaded: mb(state.loaded), total: mb(state.total) }) : t('warmup.downloadingUnknown', { loaded: mb(state.loaded) })}
          </p>
          {state.total && <ProgressBar value={(state.loaded / state.total) * 100} label={t('warmup.downloadLabel')} />}
        </div>
      )}
      {state.status === 'error' && (
        <p role="alert">
          {t('warmup.datasetError')} <Button size="s" onClick={onRetry}>{t('catalog.retry')}</Button>
        </p>
      )}
      {state.status === 'ready' && (
        <details className={styles.schema}>
          <summary>{t('warmup.tables', { count: state.tables.length })}</summary>
          <ul>
            {state.tables.map((tb) => (
              <li key={tb.name}>
                <div className={styles.tableHead}>
                  <code>{tb.name}</code>
                  <span className={styles.muted}>{tb.kind === 'view' ? t('warmup.view') : t('warmup.tableRows', { count: tb.rows, formatted: tb.rows.toLocaleString(i18n.language) })}</span>
                  <Button
                    size="s"
                    variant="ghost"
                    aria-expanded={preview?.table === tb.name}
                    onClick={() =>
                      preview?.table === tb.name
                        ? setPreview(undefined)
                        : void sqlRunner.run(dataset, '', `SELECT * FROM \`${tb.name}\` LIMIT 5`, 5).then((result) => setPreview({ table: tb.name, result }), () => undefined)
                    }
                  >
                    {preview?.table === tb.name ? t('warmup.hidePreview') : t('warmup.preview')}
                  </Button>
                </div>
                <p className={styles.columns}>{tb.columns.map((c, i) => `${c}${tb.types[i] ? ` ${tb.types[i]!.toLowerCase()}` : ''}`).join(' · ')}</p>
                {preview?.table === tb.name && preview.result.ok && preview.result.columns && (
                  <ResultTable columns={preview.result.columns} rows={preview.result.rows} label={t('warmup.previewOf', { table: tb.name })} />
                )}
              </li>
            ))}
          </ul>
        </details>
      )}
      {state.status === 'ready' && <SchemaDiagramToggle tables={state.tables} />}
    </Card>
  );
}
