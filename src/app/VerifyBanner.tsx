import { MailCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { checkVerification, resendVerification } from '../data/actions';
import { Button } from '../ui/Button';
import { useToast } from '../ui/Toast';
import { useAction } from '../ui/useAction';
import styles from './VerifyBanner.module.css';

/** Shown until the account's email address is verified. */
export function VerifyBanner({ email }: { email: string }) {
  const { t } = useTranslation();
  const toast = useToast();
  const { pending, error, run } = useAction();

  return (
    <div className={styles.banner} role="status">
      <MailCheck size={20} aria-hidden="true" />
      <p>
        {t('verify.text', { email })}
        {error && <strong className={styles.error}> {error}</strong>}
      </p>
      <div className={styles.actions}>
        <Button
          size="s"
          disabled={pending}
          onClick={() => void run(resendVerification).then((r) => r.ok && toast(t('verify.sent'), 'success'))}
        >
          {t('verify.resend')}
        </Button>
        <Button
          size="s"
          variant="primary"
          disabled={pending}
          onClick={() => void run(checkVerification)}
        >
          {t('verify.done')}
        </Button>
      </div>
    </div>
  );
}
