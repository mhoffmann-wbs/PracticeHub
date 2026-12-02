import { ArrowLeft, Send, Undo2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { NotFound } from '../../app/NotFound';
import { RequireInstructor } from '../../app/RequireInstructor';
import { usePageTitle } from '../../app/usePageTitle';
import { describeAssignment, formatDateTime } from '../../catalog/assignmentText';
import { useContentItem, useFreshEntry } from '../../catalog/useCatalog';
import { WithCatalog } from '../../catalog/WithCatalog';
import { isAnswerable, quizItemSchema, type QuizItem, type QuizKey } from '../../content/quiz/model';
import { rescoreAttempts } from '../../content/quiz/results';
import type { Catalog, CatalogEntry } from '../../content/schema';
import { resultsReleased, timedStatus, type TimedAssignment } from '../../data/assignmentModel';
import { publishResults, useAssignmentAttempts, useBatchAssignments, usePublishedResults, withdrawResults } from '../../data/assignments';
import type { Attempt } from '../../data/attempts';
import { useBatch, useMembers } from '../../data/batches';
import type { Batch, Member } from '../../data/schemas';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { FormError } from '../../ui/Field';
import { Skeleton } from '../../ui/Skeleton';
import { useAction } from '../../ui/useAction';
import { CsvExport } from '../../ui/CsvExport';
import { QuestionStats } from '../quizzes/QuestionStats';
import { quizResultsCsv } from '../quizzes/resultsCsv';
import { catalogKeyLoader } from '../quizzes/sources';
import styles from './Batches.module.css';
import { PersonName } from '../../ui/PersonName';

export function AssignmentResultsPage() {
  const { batchId = '', assignmentId = '' } = useParams();
  return (
    <RequireInstructor>
      <WithCatalog>{(catalog) => <Loader catalog={catalog} batchId={batchId} assignmentId={assignmentId} />}</WithCatalog>
    </RequireInstructor>
  );
}

function Loader({ catalog, batchId, assignmentId }: { catalog: Catalog; batchId: string; assignmentId: string }) {
  const batch = useBatch(batchId);
  const assignments = useBatchAssignments(batchId);
  const assignment = assignments.status === 'ready' ? assignments.data.find((a) => a.id === assignmentId) : undefined;
  const entry = useFreshEntry(catalog, assignment?.contentKey);
  if (batch.status === 'loading' || assignments.status === 'loading' || entry.status === 'checking') return <Skeleton lines={8} height={20} />;
  if (batch.status !== 'ready' || !batch.data || assignment?.kind !== 'timed' || entry.status !== 'found') return <NotFound />;
  return <Results catalog={catalog} batch={batch.data} assignment={assignment} entry={entry.entry} />;
}

function Results({ catalog, batch, assignment, entry }: { catalog: Catalog; batch: Batch; assignment: TimedAssignment; entry: CatalogEntry }) {
  const { t } = useTranslation();
  usePageTitle(t('results.title', { title: entry.title }));
  const item = useContentItem(catalog, entry, quizItemSchema);
  const [key, setKey] = useState<QuizKey | 'error'>();
  useEffect(() => {
    catalogKeyLoader(entry.id, catalog.version)().then(setKey, () => setKey('error'));
  }, [entry.id, catalog.version]);
  const members = useMembers(batch.id);
  const attempts = useAssignmentAttempts(assignment);

  return (
    <>
      <Link to={`/batches/${batch.id}`} className={styles.back}>
        <ArrowLeft size={16} aria-hidden="true" />
        {batch.name}
      </Link>
      <h1>{t('results.title', { title: entry.title })}</h1>
      {item.status === 'error' || key === 'error' || attempts.status === 'error' ? (
        <p role="alert">{t('results.loadError')}</p>
      ) : item.status !== 'ready' || !key || attempts.status !== 'ready' || members.status !== 'ready' ? (
        <Skeleton lines={8} />
      ) : (
        <ResultsView item={item.item} keyData={key} assignment={assignment} members={members.data} attempts={attempts.data} />
      )}
    </>
  );
}

function ResultsView({ item, keyData, assignment, members, attempts }: { item: QuizItem; keyData: QuizKey; assignment: TimedAssignment; members: Member[]; attempts: Attempt[] }) {
  const { t, i18n } = useTranslation();
  const [now] = useState(() => Date.now());
  const published = usePublishedResults(assignment);
  const action = useAction();
  const results = useMemo(
    () =>
      rescoreAttempts(
        item,
        keyData,
        attempts.map((a) => ({ id: a.id, uid: a.uid, answers: a.answers, points: a.points, submittedAt: a.submittedAt?.toMillis() ?? 0 })),
      ),
    [item, keyData, attempts],
  );
  const byUid = new Map(results.students.map((s) => [s.uid, s]));
  // Members, then anyone who submitted and has left the batch since.
  const rows = [
    ...members.map((m) => ({ uid: m.uid, name: m.displayName, guest: m.guest })),
    ...results.students.filter((s) => !members.some((m) => m.uid === s.uid)).map((s) => ({ uid: s.uid, name: t('results.formerMember'), guest: false })),
  ];
  const scored = results.students.filter((s) => s.result.percent !== null);
  const average = scored.length ? Math.round(scored.reduce((sum, s) => sum + (s.result.percent ?? 0), 0) / scored.length) : null;
  const open = timedStatus(assignment, now) !== 'closed';
  const publishedAt = published.status === 'ready' ? published.data?.updatedAt?.toDate() : undefined;
  const date = (ms: number) => formatDateTime(ms, i18n.language);

  return (
    <>
      <p className={styles.muted}>
        {describeAssignment(assignment, t, i18n.language, now)} · {t(`assign.releases.${assignment.releaseResults}`)}
        {resultsReleased(assignment, now) ? ` · ${t('results.released')}` : ''}
      </p>
      {open && <p className={styles.notice}>{t('results.stillOpen')}</p>}

      <Card as="section" aria-labelledby="publish-title" className={styles.progressCard}>
        <h2 id="publish-title">{t('results.publishTitle')}</h2>
        <p className={styles.muted}>{t('results.publishHint')}</p>
        {publishedAt && <p>{t('results.publishedAt', { date: date(publishedAt.getTime()) })}</p>}
        <FormError>{action.error}</FormError>
        <div className={styles.headerActions}>
          <Button
            variant="primary"
            icon={<Send size={16} />}
            disabled={action.pending || results.students.length === 0}
            onClick={() => void action.run(() => publishResults(assignment, { students: results.students.length, questions: results.questions }))}
          >
            {publishedAt ? t('results.republish') : t('results.publish')}
          </Button>
          {(publishedAt || assignment.released) && (
            <Button icon={<Undo2 size={16} />} disabled={action.pending} onClick={() => void action.run(() => withdrawResults(assignment))}>
              {t('results.withdraw')}
            </Button>
          )}
        </div>
      </Card>

      <Card as="section" aria-labelledby="students-title" className={styles.progressCard}>
        <div className={styles.cardHeader}>
          <h2 id="students-title">{t('results.students', { submitted: members.filter((m) => byUid.has(m.uid)).length, total: members.length })}</h2>
          <CsvExport
            fileName={`${item.id}-${assignment.id}-results`}
            rows={() => quizResultsCsv(item, results, (uid) => rows.find((r) => r.uid === uid)?.name ?? uid, t, (uid) => !!rows.find((r) => r.uid === uid)?.guest)}
            disabled={!results.students.length}
          />
        </div>
        {average !== null && <p className={styles.muted}>{t('results.average', { percent: average })}</p>}
        <div className={styles.tableScroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">{t('account.displayName')}</th>
                <th scope="col">{t('results.submittedAt')}</th>
                <th scope="col">{t('results.score')}</th>
                <th scope="col">{t('results.attempts')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const s = byUid.get(row.uid);
                return (
                  <tr key={row.uid}>
                    <th scope="row">
                      <PersonName name={row.name} guest={row.guest} />
                    </th>
                    <td>{s ? date(s.submittedAt) : <span className={styles.muted}>{t('results.notSubmitted')}</span>}</td>
                    <td>
                      {s && (s.result.percent === null ? '–' : `${s.result.points} / ${s.result.maxPoints} (${s.result.percent} %)`)}
                      {s?.adjusted && <span className={styles.muted} title={t('results.adjustedHint')}> · {t('results.adjusted')}</span>}
                    </td>
                    <td>{s?.attempts ?? ''}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Card as="section" aria-labelledby="questions-title" className={styles.progressCard}>
        <h2 id="questions-title">{t('results.questions')}</h2>
        <ol className={styles.questionStats}>
          {item.questions.filter(isAnswerable).map((q) => (
            <li key={q.id}>
              <strong>{q.title}</strong>
              <QuestionStats question={q} stats={results.questions[q.id]} students={results.students.length} />
            </li>
          ))}
        </ol>
      </Card>
    </>
  );
}
