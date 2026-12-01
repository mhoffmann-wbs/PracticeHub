import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { usePageTitle } from '../../app/usePageTitle';
import { sendPasswordReset } from '../../data/auth';
import { Button } from '../../ui/Button';
import { Field, FormError, FormStack, Input } from '../../ui/Field';
import { useAction } from '../../ui/useAction';
import { AuthLayout } from './AuthLayout';
import styles from './AuthLayout.module.css';

export function ResetPasswordPage() {
  const { t } = useTranslation();
  usePageTitle(t('account.resetPassword'));
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const { pending, error, run } = useAction();

  return (
    <AuthLayout title={t('account.resetPassword')}>
      {sent ? (
        <p role="status">{t('account.resetSent', { email })}</p>
      ) : (
        <FormStack
          onSubmit={(e) => {
            e.preventDefault();
            void run(() => sendPasswordReset(email)).then((r) => r.ok && setSent(true));
          }}
        >
          <p>{t('account.resetIntro')}</p>
          <Field label={t('account.email')}>
            {(p) => <Input {...p} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />}
          </Field>
          <FormError>{error}</FormError>
          <Button type="submit" variant="primary" disabled={pending}>
            {t('account.sendResetLink')}
          </Button>
        </FormStack>
      )}
      <div className={styles.links}>
        <Link to="/account/signin">{t('account.backToSignIn')}</Link>
      </div>
    </AuthLayout>
  );
}
