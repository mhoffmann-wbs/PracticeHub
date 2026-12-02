import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { resultsReleased, type Assignment } from '../../data/assignmentModel';
import type { Attempt } from '../../data/attempts';
import { useSession } from '../../data/session';
import type { MyResult } from './local';
import styles from './Quizzes.module.css';

const scoreText = (points: number, max: number, percent: number | null) => (percent === null ? '–' : `${points} / ${max} (${percent} %)`);

/**
 * Whether the student may see a timed attempt's score: as its assignment says. Without the
 * assignment (removed, or the student left the batch) the score shows.
 */
export function attemptReleased(attempt: Attempt, assignments: readonly Assignment[] | undefined, now: number): boolean {
  if (attempt.mode !== 'timed') return true;
  const assignment = assignments?.find((a) => a.id === attempt.assignmentId && a.batchId === attempt.batchId);
  return assignment?.kind !== 'timed' || resultsReleased(assignment, now);
}

/** Earlier results of a quiz, newest first. Repo quiz attempts link to their review. */
export function AttemptList({ attempts, results, title, showQuiz }: { attempts?: Attempt[]; results?: MyResult[]; title: string; showQuiz?: boolean }) {
  const { t, i18n } = useTranslation();
  const session = useSession();
  const assignments = session.status === 'signedIn' ? session.assignments : undefined;
  const [now] = useState(() => Date.now());
  const date = (d: Date) => d.toLocaleString(i18n.language, { dateStyle: 'medium', timeStyle: 'short' });
  if (!attempts?.length && !results?.length) return null;
  return (
    <section className={styles.history} aria-label={title}>
      <h2>{title}</h2>
      <ul className={styles.list}>
        {attempts?.map((a) => (
          <li key={a.id}>
            <span className={styles.grow}>
              <Link to={`/quizzes/attempts/${a.id}`}>{showQuiz ? a.title : t('quiz.attemptOf', { date: a.submittedAt ? date(a.submittedAt.toDate()) : '…' })}</Link>
              {showQuiz && a.submittedAt && <span className={styles.muted}> · {date(a.submittedAt.toDate())}</span>}
            </span>
            <span>
              {a.mode === 'timed' && <span className={styles.muted}>{t('timed.title')} · </span>}
              {a.mode === 'live' && <span className={styles.muted}>{t('live.attemptLabel')} · </span>}
              {attemptReleased(a, assignments, now) ? scoreText(a.points, a.maxPoints, a.percent) : t('timed.pending')}
            </span>
          </li>
        ))}
        {results?.map((r) => (
          <li key={r.id}>
            <span className={styles.grow}>
              {showQuiz ? <Link to={`/quizzes/mine/${r.quizId}`}>{r.title}</Link> : date(new Date(r.submittedAt))}
              {showQuiz && <span className={styles.muted}> · {date(new Date(r.submittedAt))}</span>}
            </span>
            <span>{scoreText(r.points, r.maxPoints, r.percent)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
