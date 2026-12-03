import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { NotFound } from '../../app/NotFound';
import { usePageTitle } from '../../app/usePageTitle';
import { catalogStore, contentUrl, fetchJson } from '../../catalog/store';
import { WithCatalog } from '../../catalog/WithCatalog';
import { quizItemSchema, type Answer, type QuizItem, type QuizKey } from '../../content/quiz/model';
import type { Catalog } from '../../content/schema';
import type { TimedAssignment } from '../../data/assignmentModel';
import { usePublishedResults } from '../../data/assignments';
import { getAttempt, type Attempt } from '../../data/attempts';
import { useLiveResults } from '../../data/liveSessions';
import type { LiveResult } from '../../data/schemas';
import { useSession } from '../../data/session';
import { Card } from '../../ui/Card';
import { MarkdownImages } from '../../ui/Markdown';
import { ProgressBar } from '../../ui/Progress';
import { Skeleton } from '../../ui/Skeleton';
import { ReportTarget } from '../reports/ReportButton';
import { Review } from './player/QuizRunner';
import { calibration } from '../../content/quiz/live';
import { CalibrationLine } from './Calibration';
import { attemptReleased } from './AttemptList';
import { QuizHeader } from './QuizHeader';
import { catalogKeyLoader } from './sources';
import { quizImages } from './images';
import styles from './Quizzes.module.css';

/** Review of a submitted attempt at a repo quiz (also after the quiz changed: removed questions are skipped). */
export function AttemptPage() {
  const { attemptId = '' } = useParams();
  return <WithCatalog>{(catalog) => <AttemptView catalog={catalog} attemptId={attemptId} />}</WithCatalog>;
}

type State = { status: 'loading' } | { status: 'missing' } | { status: 'ready'; attempt: Attempt; item: QuizItem; key: QuizKey };

function AttemptView({ catalog, attemptId }: { catalog: Catalog; attemptId: string }) {
  const { t } = useTranslation();
  const [state, setState] = useState<State>({ status: 'loading' });
  usePageTitle(state.status === 'ready' ? state.attempt.title : t('quiz.attempt'));

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const attempt = await getAttempt(attemptId).catch(() => undefined);
      const entry = attempt && catalog.entries.find((e) => e.key === attempt.contentKey);
      if (attempt && !entry) {
        // A quiz published after the app was opened: a newer catalog runs this again.
        await catalogStore.refresh();
        const latest = catalogStore.getState();
        if (latest.status === 'ready' && latest.catalog.version !== catalog.version) return;
      }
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
  return (
    <MarkdownImages.Provider value={quizImages(state.item)}>
      <AttemptReview attempt={state.attempt} item={state.item} keyData={state.key} />
    </MarkdownImages.Provider>
  );
}

function AttemptReview({ attempt, item, keyData }: { attempt: Attempt; item: QuizItem; keyData: QuizKey }) {
  const { t, i18n } = useTranslation();
  const session = useSession();
  const assignments = session.status === 'signedIn' ? session.assignments : undefined;
  const [now] = useState(() => Date.now());
  const assignment = assignments?.find((a): a is TimedAssignment => a.kind === 'timed' && a.id === attempt.assignmentId && a.batchId === attempt.batchId);
  const published = usePublishedResults(assignment);
  const live = useLiveResults(attempt.sessionId ?? '', attempt.mode === 'live' && attempt.sessionId !== undefined);
  const stats = published.status === 'ready' && published.data ? published.data : live.status === 'ready' ? liveStats(live.data) : undefined;

  if (!attemptReleased(attempt, assignments, now)) {
    return (
      <>
        <QuizHeader title={attempt.title} backTo="/quizzes?tab=history" />
        <Card className={styles.history}>
          <p>{attempt.submittedAt?.toDate().toLocaleString(i18n.language, { dateStyle: 'full', timeStyle: 'short' })}</p>
          <p role="status">
            <strong>{t('timed.submitted')}</strong> {assignment?.releaseResults === 'manual' ? t('timed.pendingManual') : t('timed.pendingLater')}
          </p>
        </Card>
      </>
    );
  }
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
        {attempt.game && (
          <p>
            {attempt.game.won
              ? t('live.yourTeamWon', { team: attempt.game.teamName })
              : t('live.yourTeamRank', { team: attempt.game.teamName, rank: attempt.game.teamRank, points: attempt.game.teamPoints.toLocaleString(i18n.language) })}
          </p>
        )}
        {attempt.bets && <CalibrationLine calibration={calibration(Object.entries(attempt.bets).map(([q, bet]) => ({ bet, correct: attempt.results[q]?.correct === true })))} />}
        {attempt.mode === 'live' && attempt.livePoints !== undefined && attempt.rank !== undefined && (
          <p>{t('live.totalRank', { total: attempt.livePoints.toLocaleString(i18n.language), rank: attempt.rank })}</p>
        )}
      </Card>
      <h2>{t('quiz.review')}</h2>
      <ReportTarget.Provider value={attempt.contentKey}>
        <Review
          item={item}
          answers={attempt.answers as Record<string, Answer>}
          keyData={keyData}
          stats={stats}
          notes={attempt.bets ? Object.fromEntries(Object.entries(attempt.bets).map(([q, bet]) => [q, t('bets.yourBet', { label: t(`bets.levels.${bet}`), bet })])) : undefined}
        />
      </ReportTarget.Provider>
    </>
  );
}

/** A live session's revealed results in the shape the review shows under each question. */
function liveStats(results: Record<string, LiveResult>) {
  const entries = Object.entries(results);
  if (!entries.length) return undefined;
  return { students: Math.max(...entries.map(([, r]) => r.participants)), questions: Object.fromEntries(entries.map(([id, r]) => [id, r.stats])) };
}
