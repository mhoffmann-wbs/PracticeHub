import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { InstructorOnly } from '../../app/RequireInstructor';
import { usePageTitle } from '../../app/usePageTitle';
import { AssignedStrip } from '../../catalog/AssignedStrip';
import { CatalogBrowser } from '../../catalog/CatalogBrowser';
import { compareEntries } from '../../catalog/search';
import { useContentAccess, visibleEntries } from '../../catalog/access';
import { WithCatalog } from '../../catalog/WithCatalog';

const MATERIAL_TYPES = ['material'];

export function MaterialListPage() {
  const { t } = useTranslation();
  usePageTitle(t('nav.materials'));
  const access = useContentAccess();
  return (
    <>
      <h1>{t('nav.materials')}</h1>
      <p className="lead">{t('material.lead')}</p>
      <InstructorOnly>
        <p>
          <Link to="/material/repo/new">{t('materialEditor.newTitle')}</Link>
        </p>
      </InstructorOnly>
      <AssignedStrip types={MATERIAL_TYPES} />
      <WithCatalog>
        {(catalog) => (
          <CatalogBrowser catalog={catalog} entries={visibleEntries(catalog, access).filter((e) => e.type === 'material')} sort={compareEntries} />
        )}
      </WithCatalog>
    </>
  );
}
