import { Languages, Monitor, Moon, Search, Sun, UserRound } from 'lucide-react';
import { useId, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, Outlet } from 'react-router';
import { LANGUAGES, type Language } from '../i18n';
import { IconButton } from '../ui/Button';
import { Logo } from '../ui/Logo';
import { THEMES, useTheme } from '../ui/theme';
import { useToast } from '../ui/Toast';
import { navEntries, type Role, type Section } from './section';
import { SectionsContext } from './SectionsContext';
import styles from './Shell.module.css';

const THEME_ICONS = { system: Monitor, light: Sun, dark: Moon };

// Until accounts exist (step 3), everyone is a student.
const role: Role = 'student';

export function Shell({ sections }: { sections: readonly Section[] }) {
  const { t } = useTranslation();
  const entries = useMemo(() => navEntries(sections, role), [sections]);

  return (
    <SectionsContext.Provider value={entries}>
      <a href="#main" className={styles.skip} onClick={(e) => skipToMain(e)}>
        {t('app.skipToContent')}
      </a>
      <div className={styles.layout}>
        <TopBar />
        <nav className={styles.sideNav} aria-label={t('nav.label')}>
          <ul>
            {entries.map((entry) => (
              <li key={entry.id}>
                <NavLink to={entry.to} end={entry.to === '/'} className={styles.sideLink}>
                  <entry.icon size={20} aria-hidden="true" />
                  {t(entry.labelKey)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <main id="main" tabIndex={-1} className={styles.main}>
          <div className={styles.content}>
            <Outlet />
          </div>
        </main>
        <nav className={styles.bottomNav} aria-label={t('nav.label')}>
          {entries.map((entry) => (
            <NavLink key={entry.id} to={entry.to} end={entry.to === '/'} className={styles.bottomLink}>
              <entry.icon size={22} aria-hidden="true" />
              <span>{t(entry.labelKey)}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </SectionsContext.Provider>
  );
}

// With hash routing, a plain "#main" link would be read as a route, so move focus directly.
function skipToMain(e: React.MouseEvent) {
  e.preventDefault();
  document.getElementById('main')?.focus();
}

function TopBar() {
  const { t, i18n } = useTranslation();
  const [theme, setTheme] = useTheme();
  const toast = useToast();
  const searchHint = useId();

  const ThemeIcon = THEME_ICONS[theme];
  const nextTheme = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length] ?? 'system';
  const language = (LANGUAGES.includes(i18n.language as Language) ? i18n.language : 'en') as Language;
  const nextLanguage: Language = language === 'en' ? 'de' : 'en';

  return (
    <header className={styles.topBar}>
      <Link to="/" className={styles.brand}>
        <Logo />
        <span>{t('app.name')}</span>
      </Link>
      <div className={styles.search}>
        <Search size={18} aria-hidden="true" />
        <input type="search" disabled placeholder={t('topbar.searchPlaceholder')} aria-label={t('topbar.search')} aria-describedby={searchHint} />
        <span id={searchHint} className="visually-hidden">
          {t('topbar.searchSoon')}
        </span>
      </div>
      <div className={styles.actions}>
        <button
          type="button"
          className={styles.languageButton}
          onClick={() => void i18n.changeLanguage(nextLanguage)}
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
        <IconButton label={t('account.label')} icon={<UserRound size={20} />} onClick={() => toast(t('account.signInSoon'))} />
      </div>
    </header>
  );
}
