import { Radio } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { freshNotices } from '../../data/liveModel';
import { useSession } from '../../data/session';
import { useNow } from '../../ui/useNow';
import styles from './LiveBanner.module.css';

/** "Live now: <quiz>" for students whose batch is invited to a live session (not on its own page). */
export function LiveBanner() {
  const { t } = useTranslation();
  const session = useSession();
  const { pathname } = useLocation();
  const now = useNow(60_000);
  if (session.status !== 'signedIn') return null;
  const notices = freshNotices(session.live, now).filter((n) => !pathname.startsWith(`/live/${n.sessionId}`));
  // One session per quiz, even if it was announced to several of the student's batches.
  const unique = [...new Map(notices.map((n) => [n.sessionId, n])).values()];
  if (!unique.length) return null;
  return (
    <div className={styles.banner} role="status">
      {unique.map((n) => (
        <p key={n.sessionId}>
          <Radio size={20} aria-hidden="true" />
          <span>
            <strong>{t('live.liveNow')}</strong> {n.title}
          </span>
          <Link to={`/live/${n.sessionId}`} className={styles.join}>
            {t('live.join')}
          </Link>
        </p>
      ))}
    </div>
  );
}
