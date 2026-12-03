import { SectionPanels } from '../SectionPanels';
import { ArrowLeft } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { NotFound } from '../../../app/NotFound';
import { RequireInstructor } from '../../../app/RequireInstructor';
import { isTracked } from '../../../app/section';
import { useContentTypes } from '../../../app/SectionsContext';
import { usePageTitle } from '../../../app/usePageTitle';
import { formatDateTime } from '../../../catalog/assignmentText';
import { useVocabulary } from '../../../catalog/useCatalog';
import { WithCatalog } from '../../../catalog/WithCatalog';
import type { Catalog } from '../../../content/schema';
import { useBatchAssignments } from '../../../data/assignments';
import type { Attempt } from '../../../data/attempts';
import { useBatch } from '../../../data/batches';
import { useStudentDetail, type ProgressDoc, type StudentDetail } from '../../../data/dashboard';
import type { Game } from '../../../data/gameModel';
import type { Batch } from '../../../data/schemas';
import { Card } from '../../../ui/Card';
import { Skeleton } from '../../../ui/Skeleton';
import { formatDuration } from '../../../ui/format';
import { studentTotals, weakTopics, type QuestionResults, type StudentRow } from './model';
import { questionResultsOf, useColumns, useContentDashboards } from './useDashboard';
import styles from './Dashboard.module.css';
import { PersonName } from '../../../ui/PersonName';

// One student of a batch: what they did, when, how well, and where they struggle. Reads their
// item documents, attempts and profile (instructors see the email).

export function StudentPage() {
  const { batchId = '', uid = '' } = useParams();
  return (
    <RequireInstructor>
      <WithCatalog>{(catalog) => <Loader catalog={catalog} batchId={batchId} uid={uid} />}</WithCatalog>
    </RequireInstructor>
  );
}

function Loader({ catalog, batchId, uid }: { catalog: Catalog; batchId: string; uid: string }) {
  const { t } = useTranslation();
  const batch = useBatch(batchId);
  const assignments = useBatchAssignments(batchId);
  const detail = useStudentDetail(uid, batchId);
  if (batch.status === 'error' || (batch.status === 'ready' && !batch.data)) return <NotFound />;
  if (detail[0].status === 'error' || assignments.status === 'error') return <p role="alert">{t('dashboard.loadError')}</p>;
  if (batch.status !== 'ready' || detail[0].status !== 'ready' || assignments.status !== 'ready') return <Skeleton lines={10} />;
  return <Student catalog={catalog} batch={batch.data!} uid={uid} detail={detail[0].data} assignments={assignments.data} />;
}

/** The student's item documents as a summary-like row, for the dashboard's numbers. */
function rowOf(uid: string, name: string, progress: readonly ProgressDoc[], game: Game): StudentRow {
  const items = Object.fromEntries(
    progress.map((p) => [
      p.contentKey,
      { type: p.type, percent: p.percent, completed: p.completedAt !== null, ...(p.score !== undefined ? { score: p.score } : {}), ...(p.maxScore !== undefined ? { maxScore: p.maxScore } : {}), timeSpentSec: p.timeSpentSec, lastActiveAt: p.lastActiveAt },
    ]),
  );
  return { uid, name, summary: { items, totalTimeSec: progress.reduce((n, p) => n + p.timeSpentSec, 0), batches: [], game } };
}

type Event = { at: number; kind: 'opened' | 'completed' | 'attempt'; title: string; detail?: string };

function Student({ catalog, batch, uid, detail, assignments }: { catalog: Catalog; batch: Batch; uid: string; detail: StudentDetail; assignments: Parameters<typeof useColumns>[1] }) {
  const { t, i18n } = useTranslation();
  const vocab = useVocabulary(catalog);
  const contentTypes = useContentTypes();
  const dashboards = useContentDashboards();
  const columns = useColumns(catalog, assignments);
  const name = detail.profile?.displayName ?? detail.guestAlias ?? uid;
  usePageTitle(name);
  // Old records of types that are no longer tracked (material) are left out.
  const progress = useMemo(() => detail.progress.filter((p) => isTracked(contentTypes, p.type)), [detail.progress, contentTypes]);
  const row = useMemo(() => rowOf(uid, name, progress, detail.game), [uid, name, progress, detail.game]);
  const totals = studentTotals(row, columns);
  const entries = new Map(catalog.entries.map((e) => [e.key, e]));
  const titleOf = (key: string, fallback?: string) => entries.get(key)?.title ?? fallback ?? key;
  const typeName = (type: string) => (contentTypes[type] ? t(contentTypes[type].labelKey) : type);
  const date = (ms: number) => formatDateTime(ms, i18n.language);

  const [questions, setQuestions] = useState<Record<string, Record<string, QuestionResults>>>({});
  useEffect(() => {
    let alive = true;
    questionResultsOf(catalog, detail.attempts).then((r) => alive && setQuestions(r), () => undefined);
    return () => {
      alive = false;
    };
  }, [catalog, detail.attempts]);
  const topics = weakTopics([row], columns, questions);

  const byType = [...new Set(progress.map((p) => p.type))]
    .map((type) => {
      const mine = progress.filter((p) => p.type === type);
      return { type, time: mine.reduce((n, p) => n + p.timeSpentSec, 0), opened: mine.length, done: mine.filter((p) => p.completedAt).length };
    })
    .sort((a, b) => b.time - a.time);
  const maxTime = Math.max(1, ...byType.map((x) => x.time));

  const events: Event[] = [
    ...progress.flatMap((p): Event[] => [
      ...(p.openedAt ? [{ at: p.openedAt.toMillis(), kind: 'opened' as const, title: titleOf(p.contentKey) }] : []),
      ...(p.completedAt ? [{ at: p.completedAt.toMillis(), kind: 'completed' as const, title: titleOf(p.contentKey) }] : []),
    ]),
    ...detail.attempts.flatMap((a): Event[] =>
      a.submittedAt ? [{ at: a.submittedAt.toMillis(), kind: 'attempt', title: titleOf(a.contentKey, a.title), detail: a.percent === null ? undefined : `${a.percent} %` }] : [],
    ),
  ]
    .sort((a, b) => b.at - a.at)
    .slice(0, 30);

  const inProgress = progress.filter((p) => !p.completedAt).sort((a, b) => (b.lastActiveAt?.toMillis() ?? 0) - (a.lastActiveAt?.toMillis() ?? 0));
  const completed = progress.filter((p) => p.completedAt).sort((a, b) => (b.completedAt?.toMillis() ?? 0) - (a.completedAt?.toMillis() ?? 0));

  const itemTable = (list: ProgressDoc[], label: string) => (
    <div className={styles.tableScroll}>
      <table className={styles.table} aria-label={label}>
        <thead>
          <tr>
            <th scope="col">{t('dashboard.item')}</th>
            <th scope="col">{t('dashboard.completion')}</th>
            <th scope="col">{t('progress.time')}</th>
            <th scope="col">{t('progress.lastActive')}</th>
            <th scope="col">{t('dashboard.details')}</th>
          </tr>
        </thead>
        <tbody>
          {list.map((p) => {
            const entry = entries.get(p.contentKey);
            const Part = dashboards[p.type]?.StudentItem;
            return (
              <tr key={p.contentKey}>
                <th scope="row">
                  <Link to={`/batches/${batch.id}/items/${encodeURIComponent(p.contentKey)}`}>{titleOf(p.contentKey)}</Link>
                  <span className={styles.muted}> · {typeName(p.type)}</span>
                </th>
                <td data-number>
                  {p.percent} %{p.score !== undefined && p.maxScore ? <span className={styles.muted}> · {t('dashboard.scoreOf', { score: p.score, max: p.maxScore })}</span> : null}
                </td>
                <td data-number>{formatDuration(p.timeSpentSec, t)}</td>
                <td>{p.lastActiveAt ? date(p.lastActiveAt.toMillis()) : ''}</td>
                <td>{entry && Part ? <Part catalog={catalog} entry={entry} progress={p} attempts={detail.attempts.filter((a) => a.contentKey === p.contentKey)} /> : null}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  return (
    <>
      <Link to={`/batches/${batch.id}`} className={styles.back}>
        <ArrowLeft size={16} aria-hidden="true" /> {batch.name}
      </Link>
      <h1>
        <PersonName name={name} guest={detail.guestAlias !== undefined} />
      </h1>
      {detail.profile?.email && <p className={styles.muted}>{detail.profile.email}</p>}
      {detail.guestAlias !== undefined && <p className={styles.muted}>{t('guest.studentNote')}</p>}
      <dl className={styles.stats}>
        <div>
          <dt>{t('dashboard.completion')}</dt>
          <dd>{Math.round(totals.completion)} %</dd>
        </div>
        <div>
          <dt>{t('dashboard.doneOf')}</dt>
          <dd>
            {totals.done} / {columns.length}
          </dd>
        </div>
        <div>
          <dt>{t('dashboard.score')}</dt>
          <dd>{totals.score === undefined ? '–' : `${Math.round(totals.score)} %`}</dd>
        </div>
        <div>
          <dt>{t('progress.time')}</dt>
          <dd>{formatDuration(row.summary.totalTimeSec, t)}</dd>
        </div>
        <div>
          <dt>{t('progress.lastActive')}</dt>
          <dd>{totals.lastActive ? date(totals.lastActive.getTime()) : t('batchProgress.never')}</dd>
        </div>
        <div>
          <dt>{t('game.streak')}</dt>
          <dd>
            {t('game.days', { count: totals.streak })}
            {detail.game.best > totals.streak && <span className={styles.muted}> · {t('game.bestStreak', { count: detail.game.best })}</span>}
          </dd>
        </div>
      </dl>

      <SectionPanels batchId={batch.id} uid={uid} />

      <Card as="section" aria-labelledby="time-title" className={styles.card}>
        <h2 id="time-title">{t('dashboard.student.timePerSection')}</h2>
        {byType.length === 0 ? (
          <p className={styles.muted}>{t('dashboard.student.nothingYet')}</p>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">{t('dashboard.filter.type')}</th>
                <th scope="col">{t('progress.time')}</th>
                <th scope="col">{t('dashboard.student.openedDone')}</th>
              </tr>
            </thead>
            <tbody>
              {byType.map((x) => (
                <tr key={x.type}>
                  <th scope="row">{typeName(x.type)}</th>
                  <td>
                    <span className={styles.bar} aria-hidden="true">
                      <span style={{ width: `${(x.time / maxTime) * 100}%` }} />
                    </span>
                    {formatDuration(x.time, t)}
                  </td>
                  <td>{t('dashboard.itemTotals', { opened: x.opened, completed: x.done })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Card as="section" aria-labelledby="weak-title" className={styles.card}>
        <h2 id="weak-title">{t('dashboard.topics.title')}</h2>
        <WeakList topics={topics.filter((x) => x.correctness !== undefined || x.completion > 0).slice(0, 8)} name={(id) => vocab.topicName(id)} />
      </Card>

      <Card as="section" aria-labelledby="progress-title" className={styles.card}>
        <h2 id="progress-title">{t('dashboard.student.inProgress', { count: inProgress.length })}</h2>
        {inProgress.length ? itemTable(inProgress, t('dashboard.student.inProgress', { count: inProgress.length })) : <p className={styles.muted}>{t('dashboard.student.none')}</p>}
        <h2>{t('dashboard.student.completed', { count: completed.length })}</h2>
        {completed.length ? itemTable(completed, t('dashboard.student.completed', { count: completed.length })) : <p className={styles.muted}>{t('dashboard.student.none')}</p>}
      </Card>

      <Card as="section" aria-labelledby="attempts-title" className={styles.card}>
        <h2 id="attempts-title">{t('dashboard.student.attempts', { count: detail.attempts.length })}</h2>
        {detail.attempts.length === 0 ? <p className={styles.muted}>{t('dashboard.student.none')}</p> : <AttemptTable attempts={detail.attempts} titleOf={titleOf} />}
      </Card>

      <Card as="section" aria-labelledby="timeline-title" className={styles.card}>
        <h2 id="timeline-title">{t('dashboard.student.timeline')}</h2>
        {events.length === 0 ? (
          <p className={styles.muted}>{t('dashboard.student.nothingYet')}</p>
        ) : (
          <ol className={styles.timeline}>
            {events.map((e, i) => (
              <li key={i}>
                <time dateTime={new Date(e.at).toISOString()}>{date(e.at)}</time>
                <span>
                  {t(`dashboard.student.event.${e.kind}`, { title: e.title })}
                  {e.detail && <span className={styles.muted}> · {e.detail}</span>}
                </span>
              </li>
            ))}
          </ol>
        )}
      </Card>
    </>
  );
}

function AttemptTable({ attempts, titleOf }: { attempts: readonly Attempt[]; titleOf: (key: string, fallback?: string) => string }) {
  const { t, i18n } = useTranslation();
  return (
    <div className={styles.tableScroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">{t('dashboard.item')}</th>
            <th scope="col">{t('dashboard.student.mode')}</th>
            <th scope="col">{t('results.submittedAt')}</th>
            <th scope="col">{t('results.score')}</th>
          </tr>
        </thead>
        <tbody>
          {attempts.map((a) => (
            <tr key={a.id}>
              <th scope="row">{titleOf(a.contentKey, a.title)}</th>
              <td>{t(`dashboard.student.modes.${a.mode}`)}</td>
              <td>{a.submittedAt ? formatDateTime(a.submittedAt.toMillis(), i18n.language) : ''}</td>
              <td data-number>{a.percent === null ? '–' : `${a.points} / ${a.maxPoints} (${a.percent} %)`}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function WeakList({ topics, name }: { topics: readonly { topic: string; correctness?: number; completion: number; samples: number }[]; name: (id: string) => string }) {
  const { t } = useTranslation();
  if (!topics.length) return <p className={styles.muted}>{t('dashboard.topics.none')}</p>;
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th scope="col">{t('dashboard.topics.topic')}</th>
          <th scope="col">{t('dashboard.topics.correctness')}</th>
          <th scope="col">{t('dashboard.completion')}</th>
        </tr>
      </thead>
      <tbody>
        {topics.map((x) => (
          <tr key={x.topic}>
            <th scope="row">
              <Link to={`/topic/${x.topic}`}>{name(x.topic)}</Link>
            </th>
            <td>
              {x.correctness === undefined ? '–' : `${Math.round(x.correctness)} %`}
              {x.samples > 0 && <span className={styles.muted}> · {t('dashboard.topics.sampleCount', { count: x.samples })}</span>}
            </td>
            <td>{Math.round(x.completion)} %</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
