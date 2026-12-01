import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { InstructorOnly } from '../../app/RequireInstructor';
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
      <InstructorOnly>
        <p>
          <Link to="/material/repo/new">{t('materialEditor.newTitle')}</Link>
        </p>
      </InstructorOnly>
      <WithCatalog>
        {(catalog) => (
          <CatalogBrowser catalog={catalog} entries={visibleEntries(catalog).filter((e) => e.type === 'material')} sort={compareEntries} />
        )}
      </WithCatalog>
    </>
  );
}
