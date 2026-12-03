import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useContentTypes } from '../app/SectionsContext';
import type { Catalog, CatalogEntry } from '../content/schema';
import { LanguageFlags } from '../ui/LanguageFlags';
import { useContentAccess, visibleEntries } from './access';
import styles from './TranslationLinks.module.css';
import { versionsOf } from './translations';

/** On an item page: the item's language, and links to its versions in other languages. */
export function TranslationLinks({ catalog, entry }: { catalog: Catalog; entry: CatalogEntry }) {
  const { t } = useTranslation();
  const contentType = useContentTypes()[entry.type];
  const others = versionsOf(visibleEntries(catalog, useContentAccess()), entry).filter((e) => e.key !== entry.key);
  if (!contentType) return null;
  return (
    <span className={styles.links}>
      <LanguageFlags langs={[entry.lang]} />
      {others.map((other) => (
        <Link key={other.key} to={contentType.href(other.id)} lang={other.lang} className={styles.link}>
          <LanguageFlags langs={[other.lang]} />
          {t(`catalog.alsoIn.${other.lang}`)}
        </Link>
      ))}
    </span>
  );
}
