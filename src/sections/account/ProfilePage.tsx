import { Download, Link2, LogOut, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate } from 'react-router';
import { usePageTitle } from '../../app/usePageTitle';
import { deleteMyAccount, exportMyData } from '../../data/account';
import { changePassword, connectGitHub, disconnectGitHub, MIN_PASSWORD_LENGTH, updateMyProfile } from '../../data/auth';
import { joinBatch, leaveBatch } from '../../data/batches';
import type { Batch } from '../../data/schemas';
import { useSession, type Session } from '../../data/session';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Dialog } from '../../ui/Dialog';
import { EmptyState } from '../../ui/EmptyState';
import { Checkbox, Field, FormError, FormStack, Input } from '../../ui/Field';
import { GameCard } from '../home/game';
import { AppCard } from '../../pwa/AppCard';
import { useToast } from '../../ui/Toast';
import { useAction } from '../../ui/useAction';
import styles from './ProfilePage.module.css';

type SignedIn = Extract<Session, { status: 'signedIn' }>;

export function ProfilePage() {
  const { t } = useTranslation();
  usePageTitle(t('account.profile'));
  const session = useSession();
  if (session.status === 'disabled') return <EmptyState title={t('account.profile')} headingLevel={1}>{t('account.disabled')}</EmptyState>;
  if (session.status !== 'signedIn') return null;
  // Guests have no profile (their menu doesn't link here).
  if (session.guest) return <Navigate to="/" replace />;
  return (
    <div className={styles.page}>
      <h1>{t('account.profile')}</h1>
      <ProfileCard session={session} />
      {session.role === 'student' && <GameCard />}
      <BatchesCard session={session} />
      <GitHubCard session={session} />
      <AppCard />
      {session.user.hasPassword && <PasswordCard />}
      <DataCard hasPassword={session.user.hasPassword} />
    </div>
  );
}

function ProfileCard({ session }: { session: SignedIn }) {
  const { t } = useTranslation();
  const toast = useToast();
  const [name, setName] = useState(session.profile?.displayName ?? session.user.displayName);
  const { pending, error, run } = useAction();

  return (
    <Card as="section" aria-labelledby="profile-title">
      <h2 id="profile-title">{t('profile.title')}</h2>
      <p className={styles.muted}>{t('profile.email', { email: session.user.email })}</p>
      <FormStack
        onSubmit={(e) => {
          e.preventDefault();
          void run(() => updateMyProfile({ displayName: name })).then((r) => r.ok && toast(t('profile.saved'), 'success'));
        }}
      >
        <Field label={t('account.displayName')} hint={t('account.displayNameHint')}>
          {(p) => <Input {...p} required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />}
        </Field>
        <Checkbox
          checked={session.profile?.hideFromLeaderboards ?? false}
          onChange={(e) => void run(() => updateMyProfile({ hideFromLeaderboards: e.target.checked }))}
          label={t('profile.hideFromLeaderboards')}
        />
        <FormError>{error}</FormError>
        <div>
          <Button type="submit" variant="primary" disabled={pending || !name.trim()}>
            {t('profile.save')}
          </Button>
        </div>
      </FormStack>
    </Card>
  );
}

function BatchesCard({ session }: { session: SignedIn }) {
  const { t } = useTranslation();
  const toast = useToast();
  const [code, setCode] = useState('');
  const [leaving, setLeaving] = useState<Batch>();
  const join = useAction();
  const leave = useAction();

  return (
    <Card as="section" aria-labelledby="batches-title">
      <h2 id="batches-title">{t('batch.mine')}</h2>
      <p className={styles.muted}>{t('batch.mineIntro')}</p>
      {session.batches.length > 0 ? (
        <ul className={styles.batches}>
          {session.batches.map((b) => (
            <li key={b.id}>
              <div>
                <strong>{b.name}</strong>
                {b.archived && <span className={styles.muted}> · {t('batch.archived')}</span>}
              </div>
              <Button size="s" variant="ghost" icon={<LogOut size={16} />} onClick={() => setLeaving(b)}>
                {t('batch.leave')}
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p>{t('batch.none')}</p>
      )}
      <FormStack
        onSubmit={(e) => {
          e.preventDefault();
          void join.run(() => joinBatch(code)).then((r) => {
            if (!r.ok) return;
            setCode('');
            toast(t('batch.joined', { name: r.value }), 'success');
          });
        }}
      >
        <Field label={t('batch.password')} hint={t('batch.passwordHint')}>
          {(p) => <Input {...p} autoComplete="off" spellCheck={false} required value={code} onChange={(e) => setCode(e.target.value)} />}
        </Field>
        <FormError>{join.error}</FormError>
        <div>
          <Button type="submit" disabled={join.pending || !code.trim()}>
            {t('batch.join')}
          </Button>
        </div>
      </FormStack>
      <Dialog
        open={leaving !== undefined}
        onClose={() => setLeaving(undefined)}
        title={t('batch.leaveTitle', { name: leaving?.name })}
        footer={
          <>
            <Button onClick={() => setLeaving(undefined)}>{t('ui.cancel')}</Button>
            <Button
              variant="danger"
              disabled={leave.pending}
              onClick={() => leaving && void leave.run(() => leaveBatch(leaving.id)).then((r) => r.ok && setLeaving(undefined))}
            >
              {t('batch.leave')}
            </Button>
          </>
        }
      >
        <p>{t('batch.leaveText')}</p>
        <FormError>{leave.error}</FormError>
      </Dialog>
    </Card>
  );
}

/**
 * Instructors link the GitHub account named in content/instructors.yml; anyone may link one to
 * sign in with it. An account created with GitHub has no password, so it can't disconnect.
 */
function GitHubCard({ session }: { session: SignedIn }) {
  const { t } = useTranslation();
  const { pending, error, run } = useAction();
  const { github } = session.user;

  return (
    <Card as="section" aria-labelledby="github-title">
      <h2 id="github-title">{t('github.title')}</h2>
      <p className={styles.muted}>{t('github.intro')}</p>
      {github ? (
        <>
          <p>{t('github.connected', { name: github.name })}</p>
          <p className={styles.muted}>{session.role === 'instructor' ? t('github.isInstructor') : t('github.notListed', { id: github.id })}</p>
          {session.user.hasPassword ? (
            <div className={styles.row}>
              <Button variant="ghost" disabled={pending} onClick={() => void run(disconnectGitHub)}>
                {t('github.disconnect')}
              </Button>
            </div>
          ) : (
            <p className={styles.muted}>{t('github.onlySignIn')}</p>
          )}
        </>
      ) : (
        <div className={styles.row}>
          <Button icon={<Link2 size={16} />} disabled={pending} onClick={() => void run(connectGitHub)}>
            {t('github.connect')}
          </Button>
        </div>
      )}
      <FormError>{error}</FormError>
    </Card>
  );
}

function PasswordCard() {
  const { t } = useTranslation();
  const toast = useToast();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const { pending, error, run } = useAction();

  return (
    <Card as="section" aria-labelledby="password-title">
      <h2 id="password-title">{t('profile.passwordTitle')}</h2>
      <FormStack
        onSubmit={(e) => {
          e.preventDefault();
          void run(() => changePassword(current, next)).then((r) => {
            if (!r.ok) return;
            setCurrent('');
            setNext('');
            toast(t('profile.passwordChanged'), 'success');
          });
        }}
      >
        <Field label={t('profile.currentPassword')}>
          {(p) => <Input {...p} type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} />}
        </Field>
        <Field label={t('profile.newPassword')} hint={t('account.passwordHint', { count: MIN_PASSWORD_LENGTH })}>
          {(p) => <Input {...p} type="password" autoComplete="new-password" required minLength={MIN_PASSWORD_LENGTH} value={next} onChange={(e) => setNext(e.target.value)} />}
        </Field>
        <FormError>{error}</FormError>
        <div>
          <Button type="submit" disabled={pending || !current || !next}>
            {t('profile.changePassword')}
          </Button>
        </div>
      </FormStack>
    </Card>
  );
}

function DataCard({ hasPassword }: { hasPassword: boolean }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);
  const [password, setPassword] = useState('');
  const download = useAction();
  const remove = useAction();

  const saveExport = async () => {
    const r = await download.run(exportMyData);
    if (!r.ok) return;
    const url = URL.createObjectURL(new Blob([r.value], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'practicehub-my-data.json' });
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card as="section" aria-labelledby="data-title">
      <h2 id="data-title">{t('profile.dataTitle')}</h2>
      <p className={styles.muted}>{t('profile.dataIntro')}</p>
      <div className={styles.row}>
        <Button icon={<Download size={16} />} disabled={download.pending} onClick={() => void saveExport()}>
          {t('profile.download')}
        </Button>
        <Button variant="danger" icon={<Trash2 size={16} />} onClick={() => setDeleting(true)}>
          {t('profile.deleteAccount')}
        </Button>
      </div>
      <FormError>{download.error}</FormError>
      <Dialog
        open={deleting}
        onClose={() => setDeleting(false)}
        title={t('profile.deleteTitle')}
        footer={
          <>
            <Button onClick={() => setDeleting(false)}>{t('ui.cancel')}</Button>
            <Button
              variant="danger"
              disabled={remove.pending || (hasPassword && !password)}
              onClick={() => void remove.run(() => deleteMyAccount(hasPassword ? password : null)).then((r) => r.ok && navigate('/'))}
            >
              {hasPassword ? t('profile.deleteConfirm') : t('profile.deleteConfirmGitHub')}
            </Button>
          </>
        }
      >
        <FormStack onSubmit={(e) => e.preventDefault()}>
          <p>{hasPassword ? t('profile.deleteText') : t('profile.deleteTextGitHub')}</p>
          {hasPassword && (
            <Field label={t('account.password')}>
              {(p) => <Input {...p} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
            </Field>
          )}
          <FormError>{remove.error}</FormError>
        </FormStack>
      </Dialog>
    </Card>
  );
}
