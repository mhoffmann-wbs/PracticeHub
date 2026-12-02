import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ContentDashboard, ItemInsightsProps, StudentItemProps } from '../../app/dashboard';
import { useContentItem } from '../../catalog/useCatalog';
import { isAnswerable, quizItemSchema, type QuizKey } from '../../content/quiz/model';
import { rescoreAttempts } from '../../content/quiz/results';
import { CsvExport } from '../../ui/CsvExport';
import { Skeleton } from '../../ui/Skeleton';
import { formatDateTime } from '../../catalog/assignmentText';
import { QuestionStats } from './QuestionStats';
import { quizResultsCsv } from './resultsCsv';
import { catalogKeyLoader } from './sources';
import styles from './Quizzes.module.css';

// Quizzes on the instructor dashboard: a student's attempts, and the batch's results per
// question (latest attempt of each student, re-scored with the answer key).

function StudentItem({ attempts }: StudentItemProps) {
  const { t, i18n } = useTranslation();
  if (!attempts.length) return <span className={styles.muted}>{t('dashboard.quiz.noAttempts')}</span>;
  const latest = attempts[0]!;
  const scored = attempts.flatMap((a) => (a.percent === null ? [] : [a.percent]));
  return (
    <span>
      {t('dashboard.quiz.attempts', { count: attempts.length })}
      {latest.percent !== null && ` · ${t('dashboard.quiz.latest', { points: latest.points, max: latest.maxPoints, percent: latest.percent })}`}
      {scored.length > 1 && ` · ${t('dashboard.quiz.best', { percent: Math.max(...scored) })}`}
      {latest.submittedAt && <span className={styles.muted}> · {formatDateTime(latest.submittedAt.toMillis(), i18n.language)}</span>}
    </span>
  );
}

function ItemInsights({ catalog, entry, students, attempts }: ItemInsightsProps) {
  const { t } = useTranslation();
  const item = useContentItem(catalog, entry, quizItemSchema);
  const [key, setKey] = useState<QuizKey | 'error'>();
  useEffect(() => {
    catalogKeyLoader(entry.id, catalog.version)().then(setKey, () => setKey('error'));
  }, [entry.id, catalog.version]);
  const results = useMemo(
    () =>
      item.status === 'ready' && key && key !== 'error'
        ? rescoreAttempts(
            item.item,
            key,
            attempts.map((a) => ({ id: a.id, uid: a.uid, answers: a.answers, points: a.points, submittedAt: a.submittedAt?.toMillis() ?? 0 })),
          )
        : undefined,
    [item, key, attempts],
  );
  if (item.status === 'error' || key === 'error') return <p role="alert">{t('results.loadError')}</p>;
  if (item.status !== 'ready' || !results) return <Skeleton lines={6} />;

  const names = new Map(students.map((s) => [s.uid, s.name]));
  const nameOf = (uid: string) => names.get(uid) ?? t('results.formerMember');
  const scored = results.students.filter((s) => s.result.percent !== null);
  const average = scored.length ? Math.round(scored.reduce((sum, s) => sum + (s.result.percent ?? 0), 0) / scored.length) : null;
  return (
    <>
      <div className={styles.dashboardHead}>
        <p>
          {t('dashboard.quiz.summary', { attempted: results.students.length, total: students.length })}
          {average !== null && ` · ${t('results.average', { percent: average })}`}
        </p>
        <CsvExport fileName={`${entry.id}-results`} rows={() => quizResultsCsv(item.item, results, nameOf, t)} disabled={!results.students.length} />
      </div>
      <h2>{t('results.questions')}</h2>
      <ol className={styles.dashboardQuestions}>
        {item.item.questions.filter(isAnswerable).map((q) => (
          <li key={q.id}>
            <strong>{q.title}</strong>
            <QuestionStats question={q} stats={results.questions[q.id]} students={results.students.length} />
          </li>
        ))}
      </ol>
    </>
  );
}

export const quizDashboard: ContentDashboard = { StudentItem, ItemInsights, attempts: true };
