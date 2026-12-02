import { UserX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { leaveAsGuest } from '../data/actions';
import { Button } from '../ui/Button';
import { useAction } from '../ui/useAction';
import styles from './VerifyBanner.module.css';

/** For a guest whose batch access ended (removed by the instructor, or the batch archived). */
export function GuestEndedBanner() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pending, error, run } = useAction();
  return (
    <div className={styles.banner} role="status">
      <UserX size={20} aria-hidden="true" />
      <p>
        {t('guest.ended')}
        {error && <strong className={styles.error}> {error}</strong>}
      </p>
      <div className={styles.actions}>
        <Button size="s" disabled={pending} onClick={() => void run(leaveAsGuest).then((r) => r.ok && navigate('/'))}>
          {t('guest.leave')}
        </Button>
      </div>
    </div>
  );
}
