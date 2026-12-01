import { useTranslation } from 'react-i18next';
import { isScorable, type ItemQuestion } from '../../content/quiz/model';
import type { QuestionStats as Stats } from '../../content/quiz/results';
import styles from './Quizzes.module.css';

/** How a batch answered one question: share correct, and option counts or the most frequent answers. */
export function QuestionStats({ question, stats, students }: { question: ItemQuestion; stats: Stats | undefined; students: number }) {
  const { t } = useTranslation();
  if (!stats) return null;
  const options = question.type === 'single' || question.type === 'multi' ? question.options : [];
  const rows = stats.options
    ? options.map((o) => ({ label: o.text, count: stats.options?.[o.id] ?? 0 }))
    : Object.entries(stats.values ?? {}).map(([label, count]) => ({ label, count }));
  const max = Math.max(1, ...rows.map((r) => r.count));
  const percent = (n: number, of: number) => Math.round((n / Math.max(1, of)) * 100);

  return (
    <div className={styles.stats}>
      <p className={styles.muted}>
        {t('timed.answeredBy', { answered: stats.answered, total: students })}
        {isScorable(question) && ` · ${t('timed.correctShare', { percent: percent(stats.correct, stats.answered) })}`}
      </p>
      {rows.length > 0 && (
        <ul className={styles.bars}>
          {rows.map((r) => (
            <li key={r.label}>
              <span className={styles.barLabel}>{r.label}</span>
              <span className={styles.bar} style={{ ['--share' as string]: `${(r.count / max) * 100}%` }} aria-hidden="true" />
              <span className={styles.barCount}>{r.count}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
