import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router';
import { usePageTitle } from '../../app/usePageTitle';
import { signIn, signInWithGitHub } from '../../data/auth';
import { useSession } from '../../data/session';
import { Button } from '../../ui/Button';
import { Field, FormError, FormStack, Input } from '../../ui/Field';
import { useAction } from '../../ui/useAction';
import { AuthLayout } from './AuthLayout';
import { GitHubSignIn } from './GitHubSignIn';
import styles from './AuthLayout.module.css';

/**
 * Sign-in form. Shown at /account/signin, and by the shell at any page that needs an account,
 * in which case signing in simply reveals the page the visitor asked for.
 */
export function SignInPage() {
  const { t } = useTranslation();
  usePageTitle(t('account.signIn'));
  const session = useSession();
  const location = useLocation();
  const [params] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { pending, error, run } = useAction();

  const onSignInRoute = location.pathname === '/account/signin';
  if (session.status === 'signedIn' && onSignInRoute) return <Navigate to={params.get('next') ?? '/'} replace />;
  // Where to come back to after creating an account.
  const next = onSignInRoute ? (params.get('next') ?? '/') : `${location.pathname}${location.search}`;

  return (
    <AuthLayout title={t('account.signIn')}>
      <FormStack
        onSubmit={(e) => {
          e.preventDefault();
          void run(() => signIn(email, password));
        }}
      >
        <Field label={t('account.email')}>
          {(p) => <Input {...p} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />}
        </Field>
        <Field label={t('account.password')}>
          {(p) => <Input {...p} type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />}
        </Field>
        <FormError>{error}</FormError>
        <Button type="submit" variant="primary" disabled={pending}>
          {t('account.signIn')}
        </Button>
        <GitHubSignIn disabled={pending} onClick={() => void run(signInWithGitHub)} />
        <div className={styles.links}>
          <Link to={`/account/signup?next=${encodeURIComponent(next)}`}>{t('account.createAccount')}</Link>
          <Link to="/account/reset">{t('account.forgotPassword')}</Link>
        </div>
        <p className={styles.guestLink}>
          {t('guest.noAccount')} <Link to="/account/guest">{t('guest.joinTitle')}</Link>
        </p>
      </FormStack>
    </AuthLayout>
  );
}
