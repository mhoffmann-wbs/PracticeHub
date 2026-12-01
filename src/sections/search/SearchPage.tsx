import { Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { usePageTitle } from '../../app/usePageTitle';
import { CatalogBrowser } from '../../catalog/CatalogBrowser';
import { compareEntries } from '../../catalog/search';
import { useContentAccess, visibleEntries } from '../../catalog/access';
import { WithCatalog } from '../../catalog/WithCatalog';
import styles from './SearchPage.module.css';

export function SearchPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const access = useContentAccess();
  usePageTitle(query ? t('search.titleFor', { query }) : t('search.title'));

  const setQuery = (q: string) => {
    const next = new URLSearchParams(params);
    if (q) next.set('q', q);
    else next.delete('q');
    setParams(next, { replace: true });
  };

  return (
    <>
      <h1>{t('search.title')}</h1>
      <div className={styles.box}>
        <Search size={20} aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('topbar.searchPlaceholder')}
          aria-label={t('search.queryLabel')}
          autoFocus
        />
      </div>
      <WithCatalog>
        {(catalog) => (
          <CatalogBrowser
            catalog={catalog}
            entries={visibleEntries(catalog, access)}
            query={query}
            filters={['type', 'course', 'topic', 'lang']}
            sort={compareEntries}
            showType
          />
        )}
      </WithCatalog>
    </>
  );
}
