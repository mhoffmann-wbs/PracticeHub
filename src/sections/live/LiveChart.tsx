import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { isScorable, type ItemQuestion } from '../../content/quiz/model';
import { foldWord } from '../../content/quiz/results';
import { normalizeText } from '../../content/quiz/scoring';
import type { LiveResult } from '../../data/schemas';
import { InlineMarkdown } from '../quizzes/player/inputs';
import { isBlocked } from './profanity';
import styles from './Live.module.css';

/** How the group answered one question: bars, a word cloud, a scale, average ranks or a wall. */
export function LiveChart({ question, result, large }: { question: ItemQuestion; result: LiveResult; large?: boolean }) {
  const { t } = useTranslation();
  const { stats, key } = result;
  const percent = (n: number) => Math.round((n / Math.max(1, stats.answered)) * 100);

  let chart: React.ReactNode = null;
  if (question.type === 'single' || question.type === 'multi') {
    const correct = new Set(key?.correct ?? []);
    chart = (
      <Bars
        rows={question.options.map((o) => ({ id: o.id, label: <InlineMarkdown text={o.text} />, count: stats.options?.[o.id] ?? 0, right: correct.has(o.id) }))}
        total={stats.answered}
      />
    );
  } else if (question.type === 'scale') {
    const values = Array.from({ length: question.max - question.min + 1 }, (_, i) => question.min + i);
    const sum = values.reduce((acc, v) => acc + v * (stats.values?.[String(v)] ?? 0), 0);
    chart = (
      <>
        <Bars rows={values.map((v) => ({ id: String(v), label: String(v), count: stats.values?.[String(v)] ?? 0 }))} total={stats.answered} />
        {stats.answered > 0 && <p className={styles.chartNote}>{t('live.average', { value: Math.round((sum / stats.answered) * 10) / 10 })}</p>}
      </>
    );
  } else if (question.type === 'rank') {
    const order = key?.order;
    const rows = [...question.items].sort((a, b) => (stats.positions?.[a.id] ?? 99) - (stats.positions?.[b.id] ?? 99));
    chart = (
      <ol className={styles.ranking}>
        {rows.map((item) => (
          <li key={item.id}>
            <InlineMarkdown text={item.text} />
            <span className={styles.chartNote}>
              {stats.positions?.[item.id] !== undefined && t('live.averagePosition', { value: stats.positions[item.id] })}
              {order && ` · ${t('live.correctPosition', { n: order.indexOf(item.id) + 1 })}`}
            </span>
          </li>
        ))}
      </ol>
    );
  } else if (question.type === 'wordcloud') {
    const words = Object.entries(stats.values ?? {}).filter(([w]) => !isBlocked(w));
    const max = Math.max(1, ...words.map(([, n]) => n));
    chart = (
      <ul className={styles.cloud} aria-label={t('live.wordCloud')}>
        {words.map(([word, n]) => (
          <li key={word} style={{ fontSize: `${1 + (n / max) * (large ? 2.6 : 1.4)}rem` }}>
            {word}
            <span className="visually-hidden"> ({n})</span>
          </li>
        ))}
      </ul>
    );
  } else if (question.type === 'number' || question.type === 'text') {
    const accepted = new Set((key?.accept ?? []).map(normalizeText));
    const isRight = (value: string) =>
      question.type === 'number' ? key?.answer !== undefined && Math.abs(Number(value) - key.answer) <= (key.tolerance ?? 0) + 1e-9 : accepted.has(value);
    const entries = Object.entries(stats.values ?? {}).filter(([v]) => question.type === 'number' || !isBlocked(foldWord(v)));
    const rows = question.type === 'number' ? entries.sort((a, b) => Number(a[0]) - Number(b[0])) : entries;
    chart =
      question.type === 'number' ? (
        <Bars rows={rows.map(([v, n]) => ({ id: v, label: v, count: n, right: isRight(v) }))} total={stats.answered} />
      ) : (
        <ul className={styles.wall}>
          {rows.map(([v, n]) => (
            <li key={v} data-right={isRight(v) || undefined}>
              {v}
              {n > 1 && <span className={styles.chartNote}> ×{n}</span>}
            </li>
          ))}
        </ul>
      );
  }

  return (
    <div className={large ? styles.chartLarge : styles.chart}>
      <p className={styles.chartNote}>
        {t('live.answeredBy', { answered: stats.answered, total: result.participants })}
        {isScorable(question) && stats.answered > 0 && ` · ${t('live.rightShare', { percent: percent(stats.correct) })}`}
      </p>
      {chart}
    </div>
  );
}

function Bars({ rows, total }: { rows: { id: string; label: React.ReactNode; count: number; right?: boolean }[]; total: number }) {
  const { t } = useTranslation();
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <ul className={styles.bars}>
      {rows.map((r) => (
        <li key={r.id} data-right={r.right || undefined}>
          <span className={styles.barLabel}>
            {r.right && <Check size={18} aria-label={t('quiz.correctOption')} />}
            {r.label}
          </span>
          <span className={styles.bar} style={{ ['--share' as string]: `${(r.count / max) * 100}%` }} aria-hidden="true" />
          <span className={styles.barCount}>
            {r.count}
            <span className={styles.chartNote}> · {Math.round((r.count / Math.max(1, total)) * 100)} %</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
