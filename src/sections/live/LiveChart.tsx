import { Check } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { isScorable, type ItemQuestion } from '../../content/quiz/model';
import { foldWord } from '../../content/quiz/results';
import { normalizeText } from '../../content/quiz/scoring';
import type { LiveResult } from '../../data/schemas';
import { InlineMarkdown } from '../quizzes/player/inputs';
import { readStored, writeStored } from '../../lib/storage';
import { isBlocked } from './profanity';
import styles from './Live.module.css';

/** How counted answers (options, scale values, numbers) are drawn. */
export const CHART_LOOKS = ['bars', 'columns', 'pie'] as const;
export type ChartLook = (typeof CHART_LOOKS)[number];

const LOOK_KEY = 'liveChart';

/** The presenter's chart look, kept per browser. */
export function useChartLook(): [ChartLook, (look: ChartLook) => void] {
  const [look, setLook] = useState<ChartLook>(() => readStored(LOOK_KEY, z.enum(CHART_LOOKS)) ?? 'bars');
  return [
    look,
    (next) => {
      writeStored(LOOK_KEY, next);
      setLook(next);
    },
  ];
}

/** A, B, C … for the options, as on the projector's answer tiles. */
export const optionLetter = (index: number) => String.fromCharCode(65 + (index % 26));

/** How the group answered one question: bars (or columns, or a pie), a word cloud, a scale, average ranks or a wall. */
export function LiveChart({ question, result, large, look = 'bars' }: { question: ItemQuestion; result: LiveResult; large?: boolean; look?: ChartLook }) {
  const { t } = useTranslation();
  const { stats, key } = result;
  const percent = (n: number) => Math.round((n / Math.max(1, stats.answered)) * 100);

  let chart: React.ReactNode = null;
  if (question.type === 'single' || question.type === 'multi') {
    const correct = new Set(key?.correct ?? []);
    chart = (
      <Counts
        look={look}
        rows={question.options.map((o, i) => ({ id: o.id, mark: optionLetter(i), label: <InlineMarkdown text={o.text} />, count: stats.options?.[o.id] ?? 0, right: correct.has(o.id) }))}
        total={stats.answered}
      />
    );
  } else if (question.type === 'scale') {
    const values = Array.from({ length: question.max - question.min + 1 }, (_, i) => question.min + i);
    const sum = values.reduce((acc, v) => acc + v * (stats.values?.[String(v)] ?? 0), 0);
    chart = (
      <>
        <Counts look={look} rows={values.map((v) => ({ id: String(v), label: String(v), count: stats.values?.[String(v)] ?? 0 }))} total={stats.answered} />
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
        <Counts look={look} rows={rows.map(([v, n]) => ({ id: v, label: v, count: n, right: isRight(v) }))} total={stats.answered} />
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

interface CountRow {
  id: string;
  /** The option's letter. */
  mark?: string;
  label: React.ReactNode;
  count: number;
  right?: boolean;
}

function Counts({ look, ...props }: { look: ChartLook; rows: CountRow[]; total: number }) {
  if (look === 'pie') return <Pie {...props} />;
  if (look === 'columns') return <Columns {...props} />;
  return <Bars {...props} />;
}

const share = (n: number, total: number) => Math.round((n / Math.max(1, total)) * 100);

/** One row per answer: its letter, text and count, the bar below. */
function Bars({ rows, total }: { rows: CountRow[]; total: number }) {
  const { t } = useTranslation();
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <ul className={styles.bars}>
      {rows.map((r) => (
        <li key={r.id} data-right={r.right || undefined}>
          <span className={styles.barLabel}>
            {r.mark && <span className={styles.mark}>{r.mark}</span>}
            {r.right && <Check size={18} aria-label={t('quiz.correctOption')} />}
            <span className={styles.barText}>{r.label}</span>
          </span>
          <span className={styles.barCount}>
            {r.count}
            <span className={styles.chartNote}> · {share(r.count, total)} %</span>
          </span>
          <span className={styles.bar} style={{ ['--share' as string]: `${(r.count / max) * 100}%` }} aria-hidden="true" />
        </li>
      ))}
    </ul>
  );
}

/** Upright columns with the letters below, and the answers in full beside them. */
function Columns({ rows, total }: { rows: CountRow[]; total: number }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div className={styles.columnsChart}>
      <ul className={styles.columns} aria-hidden="true">
        {rows.map((r) => (
          <li key={r.id} data-right={r.right || undefined}>
            <span className={styles.barCount}>{r.count}</span>
            <span className={styles.column} style={{ ['--share' as string]: `${(r.count / max) * 100}%` }} />
            <span className={styles.mark}>{r.mark ?? r.label}</span>
          </li>
        ))}
      </ul>
      <Legend rows={rows} total={total} />
    </div>
  );
}

/** A pie of the answers, coloured per answer, with the answers in full beside it. */
function Pie({ rows, total }: { rows: CountRow[]; total: number }) {
  const sum = rows.reduce((acc, r) => acc + r.count, 0);
  let at = 0;
  const stops = rows.map((r, i) => {
    const from = at;
    at += (r.count / Math.max(1, sum)) * 100;
    return `${sliceColor(i)} ${from}% ${at}%`;
  });
  return (
    <div className={styles.columnsChart}>
      <div className={styles.pie} style={sum ? { background: `conic-gradient(${stops.join(', ')})` } : undefined} aria-hidden="true" />
      <Legend rows={rows} total={total} colored />
    </div>
  );
}

const sliceColor = (index: number) => `var(--chart-${(index % 6) + 1})`;

function Legend({ rows, total, colored }: { rows: CountRow[]; total: number; colored?: boolean }) {
  const { t } = useTranslation();
  return (
    <ul className={styles.legend}>
      {rows.map((r, i) => (
        <li key={r.id} data-right={r.right || undefined}>
          {colored && <span className={styles.swatch} style={{ background: sliceColor(i) }} aria-hidden="true" />}
          {r.mark && <span className={styles.mark}>{r.mark}</span>}
          {r.right && <Check size={18} aria-label={t('quiz.correctOption')} />}
          <span className={styles.barText}>{r.label}</span>
          <span className={styles.barCount}>
            {r.count}
            <span className={styles.chartNote}> · {share(r.count, total)} %</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
