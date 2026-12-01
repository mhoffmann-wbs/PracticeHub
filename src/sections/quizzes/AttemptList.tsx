import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { Attempt } from '../../data/attempts';
import type { MyResult } from './local';
import styles from './Quizzes.module.css';

const scoreText = (points: number, max: number, percent: number | null) => (percent === null ? '–' : `${points} / ${max} (${percent} %)`);

/** Earlier results of a quiz, newest first. Repo quiz attempts link to their review. */
export function AttemptList({ attempts, results, title, showQuiz }: { attempts?: Attempt[]; results?: MyResult[]; title: string; showQuiz?: boolean }) {
  const { t, i18n } = useTranslation();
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
            <span>{scoreText(a.points, a.maxPoints, a.percent)}</span>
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
