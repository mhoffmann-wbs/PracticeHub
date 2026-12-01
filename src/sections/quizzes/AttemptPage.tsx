import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { NotFound } from '../../app/NotFound';
import { usePageTitle } from '../../app/usePageTitle';
import { contentUrl, fetchJson } from '../../catalog/store';
import { WithCatalog } from '../../catalog/WithCatalog';
import { quizItemSchema, type Answer, type QuizItem, type QuizKey } from '../../content/quiz/model';
import type { Catalog } from '../../content/schema';
import { getAttempt, type Attempt } from '../../data/attempts';
import { Card } from '../../ui/Card';
import { ProgressBar } from '../../ui/Progress';
import { Skeleton } from '../../ui/Skeleton';
import { Review } from './player/QuizRunner';
import { QuizHeader } from './QuizHeader';
import { catalogKeyLoader } from './sources';
import styles from './Quizzes.module.css';

/** Review of a submitted attempt at a repo quiz (also after the quiz changed: removed questions are skipped). */
export function AttemptPage() {
  const { attemptId = '' } = useParams();
  return <WithCatalog>{(catalog) => <AttemptView catalog={catalog} attemptId={attemptId} />}</WithCatalog>;
}

type State = { status: 'loading' } | { status: 'missing' } | { status: 'ready'; attempt: Attempt; item: QuizItem; key: QuizKey };

function AttemptView({ catalog, attemptId }: { catalog: Catalog; attemptId: string }) {
  const { t, i18n } = useTranslation();
  const [state, setState] = useState<State>({ status: 'loading' });
  usePageTitle(state.status === 'ready' ? state.attempt.title : t('quiz.attempt'));

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const attempt = await getAttempt(attemptId).catch(() => undefined);
      const entry = attempt && catalog.entries.find((e) => e.key === attempt.contentKey);
      if (!attempt || !entry) return !cancelled && setState({ status: 'missing' });
      const item = quizItemSchema.parse(await fetchJson(`${contentUrl(`quiz/${entry.id}.json`)}?v=${catalog.version}`));
      const key = await catalogKeyLoader(entry.id, catalog.version)();
      const answered = new Set(Object.keys(attempt.results));
      if (!cancelled) setState({ status: 'ready', attempt, key, item: { ...item, questions: item.questions.filter((q) => answered.has(q.id)) } });
    })().catch(() => !cancelled && setState({ status: 'missing' }));
    return () => {
      cancelled = true;
    };
  }, [attemptId, catalog]);

  if (state.status === 'loading') return <Skeleton lines={8} />;
  if (state.status === 'missing') return <NotFound />;
  const { attempt, item, key } = state;
  return (
    <>
      <QuizHeader title={attempt.title} backTo="/quizzes?tab=history" />
      <Card className={styles.history}>
        <p>{attempt.submittedAt?.toDate().toLocaleString(i18n.language, { dateStyle: 'full', timeStyle: 'short' })}</p>
        {attempt.percent !== null && (
          <>
            <p>
              <strong>{t('quiz.score', { points: attempt.points, max: attempt.maxPoints })}</strong> ({attempt.percent} %)
            </p>
            <ProgressBar value={attempt.percent} label={t('quiz.scoreLabel')} />
          </>
        )}
      </Card>
      <h2>{t('quiz.review')}</h2>
      <Review item={item} answers={attempt.answers as Record<string, Answer>} keyData={key} />
    </>
  );
}
