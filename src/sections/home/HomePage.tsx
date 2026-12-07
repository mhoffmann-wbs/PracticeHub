import { lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { NavEntry } from '../../app/section';
import { useNavEntries } from '../../app/SectionsContext';
import { usePageTitle } from '../../app/usePageTitle';
import { useSession } from '../../data/session';
import { Card } from '../../ui/Card';
import { Skeleton } from '../../ui/Skeleton';
import styles from './HomePage.module.css';

// Home is part of the initial bundle; Today reads progress (Firebase), so it loads on demand.
const Today = lazy(async () => ({ default: (await import('./TodayView')).Today }));

/** The Today page: what to practise now (for signed-in users), one card per section, then what is new. */
export function HomePage() {
  const { t } = useTranslation();
  usePageTitle();
  const session = useSession();
  const entries = useNavEntries().filter((entry) => entry.id !== 'home');
  const instructorEntries = entries.filter((entry) => entry.group === 'instructor');
  const signedIn = session.status === 'signedIn';
  const name = signedIn ? session.profile?.displayName || session.user.displayName : '';

  // The section tiles; the Today view puts them between what is waiting and what is new.
  const explore = (
    <div className={styles.exploreBlock}>
      <h2 className={signedIn ? styles.explore : 'visually-hidden'}>{t('today.explore')}</h2>
      <SectionTiles entries={entries.filter((entry) => entry.group !== 'instructor')} />
      {instructorEntries.length > 0 && (
        <>
          <hr className={styles.separator} />
          <h2 className="visually-hidden">{t('home.instructorTiles')}</h2>
          <SectionTiles entries={instructorEntries} />
        </>
      )}
    </div>
  );

  return (
    <>
      <h1>{signedIn ? t('today.title') : t('home.title')}</h1>
      <p className={styles.lead}>{!signedIn ? t('home.lead') : name ? t('today.lead', { name }) : t('today.leadNoName')}</p>
      {signedIn ? (
        <Suspense
          fallback={
            <>
              <Skeleton lines={6} height={20} />
              {explore}
            </>
          }
        >
          <Today explore={explore} />
        </Suspense>
      ) : (
        explore
      )}
    </>
  );
}

function SectionTiles({ entries }: { entries: NavEntry[] }) {
  const { t } = useTranslation();
  return (
    <ul className={styles.grid}>
      {entries.map((entry) => (
        <Card as="li" interactive key={entry.id} className={styles.card}>
          <entry.icon size={28} className={styles.icon} aria-hidden="true" />
          <h3 className={styles.cardTitle}>
            <Link to={entry.to}>{t(entry.labelKey)}</Link>
          </h3>
          <p className={styles.cardText}>{t(`home.sections.${entry.id}`, { defaultValue: '' })}</p>
        </Card>
      ))}
    </ul>
  );
}
