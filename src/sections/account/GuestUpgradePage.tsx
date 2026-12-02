import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate } from 'react-router';
import { usePageTitle } from '../../app/usePageTitle';
import { MIN_PASSWORD_LENGTH } from '../../data/auth';
import { toAppError } from '../../data/errors';
import { createAccountFromGuest, moveToAccount } from '../../data/guestUpgrade';
import { useSession } from '../../data/session';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import { Checkbox, Field, FormError, FormStack, Input } from '../../ui/Field';
import { useToast } from '../../ui/Toast';
import { useAction } from '../../ui/useAction';
import { PrivacyNotice } from '../privacy/PrivacyNotice';
import { AuthLayout } from './AuthLayout';
import styles from './AuthLayout.module.css';

/** A guest creates an account, or moves to the one they have, keeping their progress (step 18). */
export function GuestUpgradePage() {
  const { t, i18n } = useTranslation();
  usePageTitle(t('guest.upgrade'));
  const session = useSession();
  const navigate = useNavigate();
  const toast = useToast();
  const guest = session.status === 'signedIn' ? session.guest : undefined;
  const [form, setForm] = useState({ displayName: guest?.alias ?? '', email: '', password: '', privacy: false });
  const [exists, setExists] = useState(false);
  const [done, setDone] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const { pending, error, run, clearError } = useAction();
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  // Once it's an account, this page has nothing more to do.
  if (session.status !== 'signedIn' || (!guest && !pending && !done)) return <Navigate to="/" replace />;

  const create = async () => {
    try {
      await createAccountFromGuest({ displayName: form.displayName, email: form.email, password: form.password, locale: i18n.language === 'de' ? 'de' : 'en' });
    } catch (err) {
      if (toAppError(err).key === 'emailInUse') {
        setExists(true);
        return;
      }
      throw err;
    }
    setDone(true);
    toast(t('guest.upgraded'), 'success');
    navigate('/', { replace: true });
  };

  const move = async () => {
    const joined = await run(() => moveToAccount(form.email, form.password));
    if (!joined.ok) return;
    setDone(true);
    toast(joined.value ? t('guest.moved') : t('guest.movedNotJoined'), joined.value ? 'success' : 'error');
    navigate('/', { replace: true });
  };

  if (exists) {
    return (
      <AuthLayout title={t('guest.existsTitle')}>
        <FormStack
          onSubmit={(e) => {
            e.preventDefault();
            void move();
          }}
        >
          <p>{t('guest.existsText', { email: form.email })}</p>
          <FormError>{error}</FormError>
          <Button type="submit" variant="primary" disabled={pending}>
            {t('guest.moveToAccount')}
          </Button>
          <Button
            disabled={pending}
            onClick={() => {
              clearError();
              setExists(false);
            }}
          >
            {t('guest.otherEmail')}
          </Button>
        </FormStack>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title={t('guest.upgrade')}>
      <FormStack
        onSubmit={(e) => {
          e.preventDefault();
          void run(create);
        }}
      >
        <p>{t('guest.upgradeIntro')}</p>
        <Field label={t('account.displayName')} hint={t('account.displayNameHint')}>
          {(p) => <Input {...p} autoComplete="nickname" required maxLength={60} value={form.displayName} onChange={(e) => set({ displayName: e.target.value })} />}
        </Field>
        <Field label={t('account.email')}>
          {(p) => <Input {...p} type="email" autoComplete="email" required value={form.email} onChange={(e) => set({ email: e.target.value })} />}
        </Field>
        <Field label={t('account.password')} hint={t('account.passwordHint', { count: MIN_PASSWORD_LENGTH })}>
          {(p) => (
            <Input
              {...p}
              type="password"
              autoComplete="new-password"
              required
              minLength={MIN_PASSWORD_LENGTH}
              value={form.password}
              onChange={(e) => set({ password: e.target.value })}
            />
          )}
        </Field>
        <Checkbox
          required
          checked={form.privacy}
          onChange={(e) => set({ privacy: e.target.checked })}
          label={
            <>
              {t('account.privacyConsent')}{' '}
              <button
                type="button"
                className={styles.inlineLink}
                onClick={(e) => {
                  e.preventDefault();
                  setShowPrivacy(true);
                }}
              >
                {t('privacy.title')}
              </button>
            </>
          }
        />
        <FormError>{error}</FormError>
        <Button type="submit" variant="primary" disabled={pending}>
          {t('account.createAccount')}
        </Button>
      </FormStack>
      <Dialog
        open={showPrivacy}
        onClose={() => setShowPrivacy(false)}
        title={t('privacy.title')}
        footer={
          <Button variant="primary" onClick={() => setShowPrivacy(false)}>
            {t('ui.close')}
          </Button>
        }
      >
        <PrivacyNotice />
      </Dialog>
    </AuthLayout>
  );
}
