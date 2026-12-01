import { useTranslation } from 'react-i18next';
import { usePageTitle } from '../../app/usePageTitle';
import { CatalogBrowser } from '../../catalog/CatalogBrowser';
import { compareEntries } from '../../catalog/search';
import { visibleEntries } from '../../catalog/useCatalog';
import { WithCatalog } from '../../catalog/WithCatalog';

export function MaterialListPage() {
  const { t } = useTranslation();
  usePageTitle(t('nav.materials'));
  return (
    <>
      <h1>{t('nav.materials')}</h1>
      <p className="lead">{t('material.lead')}</p>
      <WithCatalog>
        {(catalog) => (
          <CatalogBrowser catalog={catalog} entries={visibleEntries(catalog).filter((e) => e.type === 'material')} sort={compareEntries} />
        )}
      </WithCatalog>
    </>
  );
}
