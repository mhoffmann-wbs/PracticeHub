import { Flag, LogIn, LogOut, UserPlus, UserRound } from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { leaveAsGuest, leaveAsVisitor, signOut } from '../data/actions';
import type { Session } from '../data/session';
import { useUnseenAnswers } from '../sections/reports/seen';
import { useConfirm } from '../ui/Confirm';
import { CountBadge } from '../ui/CountBadge';
import { Tag } from '../ui/Tag';
import styles from './AccountMenu.module.css';
import { useToast } from '../ui/Toast';

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || '?';

export function AccountMenu({ session }: { session: Session }) {
  const { t } = useTranslation();
  if (session.status === 'disabled' || session.status === 'loading') return null;
  if (session.status === 'signedOut') {
    return (
      <Link to="/account/signin" className={styles.signIn}>
        <LogIn size={18} aria-hidden="true" />
        {t('account.signIn')}
      </Link>
    );
  }
  return <SignedInMenu session={session} />;
}

function SignedInMenu({ session }: { session: Extract<Session, { status: 'signedIn' }> }) {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const toast = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const name = session.profile?.displayName || session.user.displayName || session.user.email;
  const unseen = useUnseenAnswers();
  const answersLabel = t('reports.newAnswers', { count: unseen });

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    rootRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  // Arrow keys move between items, Escape closes (WAI-ARIA menu button pattern).
  const onMenuKey = (e: KeyboardEvent) => {
    const items = [...(rootRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    const index = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      items[(index + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
    }
  };

  const go = (to: string) => {
    setOpen(false);
    navigate(to);
  };

  return (
    <div className={styles.root} ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className={styles.avatar}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={unseen > 0 ? `${t('account.menu', { name })} (${answersLabel})` : t('account.menu', { name })}
        title={name}
        onClick={() => setOpen((o) => !o)}
      >
        {initials(name)}
      </button>
      {unseen > 0 && (
        <span className={styles.avatarBadge} aria-hidden="true">
          <CountBadge count={unseen} label={answersLabel} />
        </span>
      )}
      {open && (
        <div id={menuId} role="menu" className={styles.menu} onKeyDown={onMenuKey}>
          <div className={styles.who}>
            <strong>{name}</strong>
            {session.guest ? (
              <span>
                <Tag color="var(--warn)">{t('guest.tag')}</Tag> {session.batches[0]?.name}
              </span>
            ) : session.visitor ? (
              <span>
                <Tag color="var(--warn)">{t('visitor.tag')}</Tag>
              </span>
            ) : (
              <span>{session.user.email}</span>
            )}
            {session.role === 'instructor' && <span className={styles.badge}>{t('account.instructor')}</span>}
          </div>
          {session.guest && (
            <button type="button" role="menuitem" onClick={() => go('/account/upgrade')}>
              <UserPlus size={18} aria-hidden="true" />
              {t('guest.upgrade')}
            </button>
          )}
          {!session.guest && !session.visitor && (
            <button type="button" role="menuitem" onClick={() => go('/account/profile')}>
              <UserRound size={18} aria-hidden="true" />
              {t('account.profile')}
            </button>
          )}
          {(session.reports?.length ?? 0) > 0 && (
            <button type="button" role="menuitem" onClick={() => go('/reports/mine')}>
              <Flag size={18} aria-hidden="true" />
              {t('reports.mineTitle')}
              <CountBadge count={unseen} label={answersLabel} />
            </button>
          )}
          {session.guest ? (
            <button
              type="button"
              role="menuitem"
              onClick={async () => {
                setOpen(false);
                // Signing out would lose the guest access for good, so leaving is the only way out.
                if (await confirm(t('guest.leaveConfirm'), { confirmLabel: t('ui.leave'), danger: true })) void leaveAsGuest().then(() => navigate('/'), () => toast(t('errors.unknown'), 'error'));
              }}
            >
              <LogOut size={18} aria-hidden="true" />
              {t('guest.leave')}
            </button>
          ) : session.visitor ? (
            <button
              type="button"
              role="menuitem"
              onClick={async () => {
                setOpen(false);
                // Visitors have nothing but the session; leaving deletes their answers and the anonymous user.
                if (await confirm(t('visitor.leaveConfirm'), { confirmLabel: t('ui.leave'), danger: true })) void leaveAsVisitor().then(() => navigate('/'), () => toast(t('errors.unknown'), 'error'));
              }}
            >
              <LogOut size={18} aria-hidden="true" />
              {t('visitor.leave')}
            </button>
          ) : (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                void signOut().then(() => navigate('/'));
              }}
            >
              <LogOut size={18} aria-hidden="true" />
              {t('account.signOut')}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
