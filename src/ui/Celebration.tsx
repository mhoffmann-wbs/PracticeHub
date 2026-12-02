import { X } from 'lucide-react';
import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './Celebration.module.css';

const CONFETTI = 14;
const DURATION_MS = 8000;

interface CelebrationProps {
  /** Shown large in the middle, e.g. a badge's icon. */
  icon: ReactNode;
  /** The short line above, e.g. "Badge earned". */
  kicker: string;
  title: string;
  children?: ReactNode;
  /** Called on the close button, Escape, or after a few seconds. */
  onClose: () => void;
}

/**
 * A short, non-blocking celebration in the corner (a badge earned while practising), with a burst
 * of confetti unless the user prefers reduced motion. It closes by itself.
 */
export function Celebration({ icon, kicker, title, children, onClose }: CelebrationProps) {
  const { t } = useTranslation();
  useEffect(() => {
    const timer = setTimeout(onClose, DURATION_MS);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return (
    <div className={styles.region} role="status" aria-live="polite">
      <div className={styles.card}>
        <div className={styles.burst} aria-hidden="true">
          {Array.from({ length: CONFETTI }, (_, i) => (
            <span key={i} style={{ '--i': i, '--n': CONFETTI } as CSSProperties} />
          ))}
        </div>
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
        <div className={styles.text}>
          <span className={styles.kicker}>{kicker}</span>
          <strong className={styles.title}>{title}</strong>
          {children}
        </div>
        <button type="button" className={styles.close} aria-label={t('ui.dismiss')} onClick={onClose}>
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
