import { Languages, Monitor, Moon, PanelLeftClose, PanelLeftOpen, Search, Sun } from 'lucide-react';
import { Fragment, lazy, Suspense, useMemo, useState, type FormEvent } from 'react';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, NavLink, Outlet, useMatches, useNavigate } from 'react-router';
import { updateMyProfile } from '../data/actions';
import { useSession, type Session } from '../data/session';
import { LANGUAGES, type Language } from '../i18n';
import { readStored, writeStored } from '../lib/storage';
import { IconButton } from '../ui/Button';
import { Logo } from '../ui/Logo';
import { THEMES, useTheme } from '../ui/theme';
import { AccountMenu } from './AccountMenu';
import { GuestEndedBanner } from './GuestEndedBanner';
import { PageLoading } from './PageLoading';
import { contentTypesOf, navEntries, type NavEntry, type Role, type Section } from './section';
import { SectionsContext } from './SectionsContext';
import styles from './Shell.module.css';
import { useContentCleanup } from './useContentCleanup';
import { VerifyBanner } from './VerifyBanner';
import { PwaBanners } from '../pwa/PwaBanners';

const SignInPage = lazy(async () => ({ default: (await import('../sections/account/SignInPage')).SignInPage }));

const THEME_ICONS = { system: Monitor, light: Sun, dark: Moon };

const COLLAPSED_KEY = 'navCollapsed';

export function roleOf(session: Session): Role {
  if (session.status === 'disabled') return 'student';
  // Visitors of a public live session (step 39) see no navigation, like signed-out users.
  return session.status === 'signedIn' && !session.visitor ? session.role : 'guest';
}

export function Shell({ sections }: { sections: readonly Section[] }) {
  const { t } = useTranslation();
  const session = useSession();
  const role = roleOf(session);
  useContentCleanup(session);
  const info = useMemo(() => ({ nav: navEntries(sections, role), contentTypes: contentTypesOf(sections), today: sections.flatMap((s) => s.today ?? []), batchParts: sections.flatMap((s) => s.batchParts ?? []) }), [sections, role]);
  const entries = info.nav.filter((e) => !e.placement);
  const groups = (['main', 'instructor'] as const).map((group) => ({ group, items: entries.filter((e) => e.group === group) })).filter((g) => g.items.length > 0);
  const [collapsed, setCollapsed] = useState(() => readStored(COLLAPSED_KEY, z.boolean()) ?? false);
  const toggleCollapsed = () => {
    writeStored(COLLAPSED_KEY, !collapsed);
    setCollapsed(!collapsed);
  };
  const isPublic = useMatches().some((m) => (m.handle as { public?: boolean } | undefined)?.public);

  // Without an account only public pages (sign-in, privacy, ...) are open. A signed-out visitor
  // sees the sign-in page at the URL they asked for, and lands on that page after signing in.
  let page = <Outlet />;
  if (!isPublic && session.status === 'loading') page = <PageLoading inline />;
  if (!isPublic && session.status === 'signedOut') page = <SignInPage />;
  // Visitors have their live session and the public pages, nothing else.
  if (!isPublic && session.status === 'signedIn' && session.visitor) page = <Navigate to={`/live/${session.visitor.sessionId}`} replace />;

  return (
    <SectionsContext.Provider value={info}>
      <a href="#main" className={styles.skip} onClick={(e) => skipToMain(e)}>
        {t('app.skipToContent')}
      </a>
      <div className={styles.layout} data-no-nav={entries.length === 0 || undefined} data-collapsed={collapsed || undefined}>
        <TopBar session={session} links={info.nav.filter((e) => e.placement === 'top')} />
        {entries.length > 0 && (
          <nav className={styles.sideNav} aria-label={t('nav.label')}>
            {groups.map(({ group, items }) => (
              <Fragment key={group}>
                {group === 'instructor' && (
                  <h2 className={styles.sideHeading} id="nav-instructor">
                    <span>{t('nav.instructor')}</span>
                  </h2>
                )}
                <ul aria-labelledby={group === 'instructor' ? 'nav-instructor' : undefined}>
                  {items.map((entry) => (
                    <li key={entry.id}>
                      <NavLink to={entry.to} end={entry.to === '/'} className={styles.sideLink} title={collapsed ? t(entry.labelKey) : undefined}>
                        <entry.icon size={20} aria-hidden="true" />
                        <span className={styles.sideLabel}>{t(entry.labelKey)}</span>
                        {entry.badge && (
                          <span className={styles.sideBadge}>
                            <entry.badge />
                          </span>
                        )}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </Fragment>
            ))}
            <button
              type="button"
              className={styles.collapse}
              aria-expanded={!collapsed}
              aria-label={collapsed ? t('nav.expand') : t('nav.collapse')}
              title={collapsed ? t('nav.expand') : t('nav.collapse')}
              onClick={toggleCollapsed}
            >
              {collapsed ? <PanelLeftOpen size={20} aria-hidden="true" /> : <PanelLeftClose size={20} aria-hidden="true" />}
            </button>
          </nav>
        )}
        <main id="main" tabIndex={-1} className={styles.main}>
          <PwaBanners />
          {/* Accounts created with GitHub have no password and GitHub's address needs no check. */}
          {session.status === 'signedIn' && !session.guest && session.user.hasPassword && !session.user.emailVerified && <VerifyBanner email={session.user.email} />}
          {session.status === 'signedIn' && session.guest?.ended && <GuestEndedBanner />}
          {sections.map((s) => s.banner && <s.banner key={s.id} />)}
          <div className={styles.content}>
            <Suspense fallback={<PageLoading inline />}>{page}</Suspense>
          </div>
        </main>
        {entries.length > 0 && (
          <nav className={styles.bottomNav} aria-label={t('nav.label')}>
            {entries.map((entry, i) => (
              <NavLink key={entry.id} to={entry.to} end={entry.to === '/'} className={styles.bottomLink} data-group-start={(i > 0 && entry.group !== entries[i - 1]!.group) || undefined}>
                <entry.icon size={22} aria-hidden="true" />
                <span>{t(entry.labelKey)}</span>
                {entry.badge && (
                  <span className={styles.bottomBadge}>
                    <entry.badge />
                  </span>
                )}
              </NavLink>
            ))}
          </nav>
        )}
      </div>
    </SectionsContext.Provider>
  );
}

// With hash routing, a plain "#main" link would be read as a route, so move focus directly.
function skipToMain(e: React.MouseEvent) {
  e.preventDefault();
  document.getElementById('main')?.focus();
}

function submitSearch(e: FormEvent<HTMLFormElement>, navigate: (to: string) => void) {
  e.preventDefault();
  const input = e.currentTarget.elements.namedItem('q') as HTMLInputElement;
  navigate(`/search?q=${encodeURIComponent(input.value.trim())}`);
  input.value = '';
  input.blur();
}

function TopBar({ session, links }: { session: Session; links: readonly NavEntry[] }) {
  const { t, i18n } = useTranslation();
  const [theme, setTheme] = useTheme();
  const navigate = useNavigate();
  const canSearch = session.status === 'disabled' || session.status === 'signedIn';

  const ThemeIcon = THEME_ICONS[theme];
  const nextTheme = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length] ?? 'system';
  const language = (LANGUAGES.includes(i18n.language as Language) ? i18n.language : 'en') as Language;
  const nextLanguage: Language = language === 'en' ? 'de' : 'en';

  const switchLanguage = () => {
    void i18n.changeLanguage(nextLanguage);
    // Remembered in the profile too, e.g. for emails and other devices.
    if (session.status === 'signedIn' && !session.guest && !session.visitor) void updateMyProfile({ locale: nextLanguage }).catch(() => undefined);
  };

  return (
    <header className={styles.topBar}>
      <Link to="/" className={styles.brand}>
        <Logo />
        <span className={styles.brandName}>{t('app.name')}</span>
      </Link>
      {canSearch && (
        <form role="search" className={styles.search} onSubmit={(e) => submitSearch(e, navigate)}>
          <Search size={18} aria-hidden="true" />
          <input type="search" name="q" placeholder={t('topbar.searchPlaceholder')} aria-label={t('topbar.search')} />
        </form>
      )}
      <div className={styles.actions}>
        {canSearch && (
          <Link to="/search" className={styles.searchButton} aria-label={t('topbar.search')} title={t('topbar.search')}>
            <Search size={20} />
          </Link>
        )}
        {links.map((entry) => (
          <NavLink key={entry.id} to={entry.to} className={styles.topLink} aria-label={t(entry.labelKey)} title={t(entry.labelKey)}>
            <entry.icon size={20} />
          </NavLink>
        ))}
        <button
          type="button"
          className={styles.languageButton}
          onClick={switchLanguage}
          aria-label={t('language.switchTo', { language: t(`language.${nextLanguage}`) })}
          title={t('language.switchTo', { language: t(`language.${nextLanguage}`) })}
        >
          <Languages size={18} aria-hidden="true" />
          {language.toUpperCase()}
        </button>
        <IconButton
          label={t('theme.change', { current: t(`theme.${theme}`), next: t(`theme.${nextTheme}`) })}
          icon={<ThemeIcon size={20} />}
          onClick={() => setTheme(nextTheme)}
        />
        <AccountMenu session={session} />
      </div>
    </header>
  );
}
