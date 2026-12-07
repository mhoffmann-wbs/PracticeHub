import { Radio } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { isInstructor } from '../../app/RequireInstructor';
import { usePageTitle } from '../../app/usePageTitle';
import { formatDateTime } from '../../catalog/assignmentText';
import { freshNotices } from '../../data/liveModel';
import { useLiveSessions } from '../../data/liveSessions';
import { useSession } from '../../data/session';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { Skeleton } from '../../ui/Skeleton';
import { phaseKey } from './labels';
import { DeleteSessionButton } from './parts';
import styles from './Live.module.css';

/** Instructors: recent live sessions. Students: the sessions they're invited to now. */
export function LiveListPage() {
  const { t } = useTranslation();
  usePageTitle(t('live.title'));
  const session = useSession();
  return isInstructor(session) ? <Sessions /> : <Invitations />;
}

function Sessions() {
  const { t, i18n } = useTranslation();
  const sessions = useLiveSessions();
  const session = useSession();
  const me = session.status === 'signedIn' ? session.user.uid : undefined;
  return (
    <>
      <h1>{t('live.title')}</h1>
      <p className={styles.muted}>{t('live.startHint')}</p>
      {sessions.status === 'loading' && <Skeleton lines={5} height={20} />}
      {sessions.status === 'error' && <p role="alert">{t('live.loadError')}</p>}
      {sessions.status === 'ready' && sessions.data.length === 0 && <p>{t('live.noSessions')}</p>}
      {sessions.status === 'ready' && sessions.data.length > 0 && (
        <Card as="section" aria-labelledby="live-sessions" className={styles.hostCard}>
          <h2 id="live-sessions">{t('live.sessions')}</h2>
          <ul className={styles.sessionList}>
            {sessions.data.map((s) => (
              <li key={s.id}>
                <span className={styles.grow}>
                  <strong>{s.title}</strong>
                  <span className={styles.muted}>
                    {' · '}
                    {s.createdAt !== null && formatDateTime(s.createdAt, i18n.language)} · {t(phaseKey(s.phase))}
                    {s.public && ` · ${t('live.publicTag')}`}
                  </span>
                </span>
                {s.phase !== 'ended' && (
                  <>
                    <Link to={`/live/${s.id}/present`}>{t('live.presenterView')}</Link>
                    <Link to={`/live/${s.id}/host`}>{t('live.hostControls')}</Link>
                  </>
                )}
                <Link to={`/live/${s.id}/results`}>{t('live.toResults')}</Link>
                {s.hostUid === me && <DeleteSessionButton session={s} />}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}

function Invitations() {
  const { t } = useTranslation();
  const session = useSession();
  const [now] = useState(() => Date.now());
  const notices = freshNotices(session.status === 'signedIn' ? session.live : undefined, now);
  if (!notices.length) {
    return (
      <EmptyState icon={<Radio size={28} />} title={t('live.nothingLive')} headingLevel={1}>
        <p>{t('live.nothingLiveHint')}</p>
      </EmptyState>
    );
  }
  return (
    <>
      <h1>{t('live.title')}</h1>
      <ul className={styles.sessionList}>
        {[...new Map(notices.map((n) => [n.sessionId, n])).values()].map((n) => (
          <li key={n.sessionId}>
            <span className={styles.grow}>{n.title}</span>
            <Link to={`/live/${n.sessionId}`}>{t('live.join')}</Link>
          </li>
        ))}
      </ul>
    </>
  );
}
