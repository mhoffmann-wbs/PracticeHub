import { useTranslation } from 'react-i18next';
import styles from './Progress.module.css';

const clamp = (value: number) => Math.min(100, Math.max(0, Math.round(value)));

export interface ProgressProps {
  /** 0–100. */
  value: number;
  /** Accessible name, e.g. the item's title; the percentage is announced as the value. */
  label: string;
}

export function ProgressBar({ value, label }: ProgressProps) {
  const { t } = useTranslation();
  const v = clamp(value);
  return (
    <div
      className={styles.bar}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={v}
      aria-valuetext={t('ui.percentComplete', { value: v })}
    >
      <div className={styles.fill} style={{ width: `${v}%` }} data-done={v === 100 || undefined} />
    </div>
  );
}

export function ProgressRing({ value, label, size = 40 }: ProgressProps & { size?: number }) {
  const { t } = useTranslation();
  const v = clamp(value);
  const stroke = 4;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className={styles.ring}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={v}
      aria-valuetext={t('ui.percentComplete', { value: v })}
    >
      <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} className={styles.track} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        strokeWidth={stroke}
        className={styles.arc}
        data-done={v === 100 || undefined}
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - v / 100)}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" className={styles.ringText}>
        {v}
      </text>
    </svg>
  );
}
