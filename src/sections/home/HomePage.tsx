import { lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useNavEntries } from '../../app/SectionsContext';
import { usePageTitle } from '../../app/usePageTitle';
import { Card } from '../../ui/Card';
import styles from './HomePage.module.css';

// Home is part of the initial bundle; the strip reads progress (Firebase), so it loads on demand.
const AssignedStrip = lazy(async () => ({ default: (await import('../../catalog/AssignedStrip')).AssignedStrip }));

// First version of Home: a welcome and one card per section. Step 13 turns it into the Today page.
export function HomePage() {
  const { t } = useTranslation();
  usePageTitle();
  const entries = useNavEntries().filter((entry) => entry.id !== 'home');

  return (
    <>
      <h1>{t('home.title')}</h1>
      <p className={styles.lead}>{t('home.lead')}</p>
      <Suspense fallback={null}>
        <AssignedStrip />
      </Suspense>
      <ul className={styles.grid}>
        {entries.map((entry) => (
          <Card as="li" interactive key={entry.id} className={styles.card}>
            <entry.icon size={28} className={styles.icon} aria-hidden="true" />
            <h2 className={styles.cardTitle}>
              <Link to={entry.to}>{t(entry.labelKey)}</Link>
            </h2>
            <p className={styles.cardText}>{t(`home.sections.${entry.id}`, { defaultValue: '' })}</p>
          </Card>
        ))}
      </ul>
    </>
  );
}
