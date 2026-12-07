import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { usePageTitle } from '../../app/usePageTitle';
import { MIN_PASSWORD_LENGTH, signInWithGitHub, signUp } from '../../data/auth';
import { joinBatch } from '../../data/batches';
import { toAppError } from '../../data/errors';
import { useSession } from '../../data/session';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import { Checkbox, Field, FormError, FormStack, Input } from '../../ui/Field';
import { useToast } from '../../ui/Toast';
import { useAction } from '../../ui/useAction';
import { PrivacyNotice } from '../privacy/PrivacyNotice';
import { AuthLayout } from './AuthLayout';
import { GitHubSignIn } from './GitHubSignIn';
import styles from './AuthLayout.module.css';

export function SignUpPage() {
  const { t, i18n } = useTranslation();
  usePageTitle(t('account.createAccount'));
  const session = useSession();
  const navigate = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();
  const next = params.get('next') ?? '/';
  const [form, setForm] = useState({ displayName: '', email: '', password: '', code: params.get('code') ?? '', privacy: false });
  const [done, setDone] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const { pending, error, run } = useAction();
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  if (session.status === 'signedIn' && !pending && !done) return <Navigate to={next} replace />;

  /** Email and password, or GitHub; the batch password applies to both. */
  const submit = async (withGitHub = false) => {
    const created = await run(() =>
      withGitHub
        ? signInWithGitHub()
        : signUp({ displayName: form.displayName, email: form.email, password: form.password, locale: i18n.language === 'de' ? 'de' : 'en' }),
    );
    if (!created.ok) return;
    setDone(true);
    if (form.code.trim()) {
      // The account exists either way; a wrong batch password can be fixed in the profile.
      try {
        const name = await joinBatch(form.code);
        toast(t('batch.joined', { name }), 'success');
      } catch (err) {
        toast(`${t('batch.joinFailed')} ${t(`errors.${toAppError(err).key}`)}`, 'error');
      }
    }
    navigate(next, { replace: true });
  };

  return (
    <AuthLayout title={t('account.createAccount')}>
      <FormStack
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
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
        <Field label={t('batch.password')} hint={t('batch.passwordHint')}>
          {(p) => <Input {...p} autoComplete="off" spellCheck={false} value={form.code} onChange={(e) => set({ code: e.target.value })} />}
        </Field>
        <Checkbox
          required
          checked={form.privacy}
          onChange={(e) => set({ privacy: e.target.checked })}
          label={
            <>
              {t('account.privacyConsent')}{' '}
              {/* A dialog rather than a link, so the form and what's typed in it stay. */}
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
        <GitHubSignIn disabled={pending} onClick={() => void submit(true)} />
        <div className={styles.links}>
          <Link to={`/account/signin?next=${encodeURIComponent(next)}`}>{t('account.haveAccount')}</Link>
        </div>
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
