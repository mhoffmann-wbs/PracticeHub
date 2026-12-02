import { TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate } from 'react-router';
import { usePageTitle } from '../../app/usePageTitle';
import { MAX_ALIAS_LENGTH } from '../../data/guestModel';
import { joinAsGuest } from '../../data/guests';
import { useSession } from '../../data/session';
import { Button } from '../../ui/Button';
import { Field, FormError, FormStack, Input } from '../../ui/Field';
import { useAction } from '../../ui/useAction';
import { AuthLayout } from './AuthLayout';
import styles from './AuthLayout.module.css';

/** Joining a batch without an account (step 17): batch password and an alias. */
export function GuestJoinPage() {
  const { t } = useTranslation();
  usePageTitle(t('guest.joinTitle'));
  const session = useSession();
  const [code, setCode] = useState('');
  const [alias, setAlias] = useState('');
  const { pending, error, run } = useAction();

  if (session.status === 'signedIn') return <Navigate to="/" replace />;

  return (
    <AuthLayout title={t('guest.joinTitle')}>
      <FormStack
        onSubmit={(e) => {
          e.preventDefault();
          void run(() => joinAsGuest(code, alias));
        }}
      >
        <p>{t('guest.intro')}</p>
        <Field label={t('guest.code')}>
          {(p) => <Input {...p} autoComplete="off" required value={code} onChange={(e) => setCode(e.target.value)} />}
        </Field>
        <Field label={t('guest.alias')} hint={t('guest.aliasHint')}>
          {(p) => <Input {...p} autoComplete="nickname" required maxLength={MAX_ALIAS_LENGTH} value={alias} onChange={(e) => setAlias(e.target.value)} />}
        </Field>
        <p className={styles.warning}>
          <TriangleAlert size={18} aria-hidden="true" />
          <span>{t('guest.localWarning')}</span>
        </p>
        <FormError>{error}</FormError>
        <Button type="submit" variant="primary" disabled={pending}>
          {t('guest.join')}
        </Button>
        <div className={styles.links}>
          <Link to="/account/signin">{t('guest.haveAccount')}</Link>
          <Link to="/privacy">{t('guest.privacy')}</Link>
        </div>
      </FormStack>
    </AuthLayout>
  );
}
