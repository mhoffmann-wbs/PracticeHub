import { Target } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BETS, calibration, type Calibration } from '../../content/quiz/live';
import type { Attempt } from '../../data/attempts';
import { Card } from '../../ui/Card';
import styles from './Quizzes.module.css';

// Confidence bets (docs/plan/29-confidence-bets.md): how often a student was right at each bet.

/** "Certain: right 4 of 5 times · fairly sure: 2 of 3 · guessing: 1 of 4". */
export function CalibrationLine({ calibration: c }: { calibration: Calibration }) {
  const { t } = useTranslation();
  const parts = [...BETS]
    .reverse()
    .filter((bet) => c[bet]?.n)
    .map((bet) => t('bets.levelRight', { label: t(`bets.levels.${bet}`), right: c[bet]!.c, count: c[bet]!.n }));
  if (!parts.length) return null;
  return (
    <p>
      <Target size={16} aria-hidden="true" /> {parts.join(' · ')}
    </p>
  );
}

/** Across a student's live quizzes with bets: how well their confidence matched (history page). */
export function CalibrationCard({ attempts }: { attempts: readonly Attempt[] }) {
  const { t } = useTranslation();
  const entries = attempts.flatMap((a) => Object.entries(a.bets ?? {}).map(([q, bet]) => ({ bet, correct: a.results[q]?.correct === true })));
  if (!entries.length) return null;
  const c = calibration(entries);
  const certain = c[3];
  return (
    <Card as="section" aria-labelledby="calibration-title" className={styles.history}>
      <h2 id="calibration-title">{t('bets.cardTitle')}</h2>
      {certain?.n ? <p>{t('bets.certainSummary', { right: certain.c, count: certain.n })}</p> : null}
      <CalibrationLine calibration={c} />
      <p className={styles.muted}>{t('bets.cardHint')}</p>
    </Card>
  );
}
