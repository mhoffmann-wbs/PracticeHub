import { Database, FileUp, GitPullRequest } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { InstructorOnly } from '../../app/RequireInstructor';
import { usePageTitle } from '../../app/usePageTitle';
import { useContentAccess, visibleEntries } from '../../catalog/access';
import { AssignedStrip } from '../../catalog/AssignedStrip';
import { CatalogBrowser } from '../../catalog/CatalogBrowser';
import { compareEntries } from '../../catalog/search';
import { WithCatalog } from '../../catalog/WithCatalog';
import type { CatalogEntry } from '../../content/schema';
import { Button } from '../../ui/Button';
import { WarmupDrafts } from './WarmupDrafts';
import styles from './Warmups.module.css';

const WARMUP_TYPES = ['warmup'];

/** Grouped by set, then warmups of a series in their order, then everything else as usual. */
const bySeries = (a: CatalogEntry, b: CatalogEntry) =>
  (a.set ?? '￿').localeCompare(b.set ?? '￿') ||
  (a.series ?? '￿').localeCompare(b.series ?? '￿') || (a.order ?? 0) - (b.order ?? 0) || compareEntries(a, b);

export function WarmupsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  usePageTitle(t('nav.warmups'));
  const access = useContentAccess();
  return (
    <>
      <h1>{t('nav.warmups')}</h1>
      <p className="lead">{t('warmup.intro')}</p>
      <InstructorOnly>
        <div className={styles.toolbar}>
          <Button icon={<GitPullRequest size={18} />} onClick={() => navigate('/warmups/repo/new')}>
            {t('warmup.new')}
          </Button>
          <Button icon={<FileUp size={18} />} onClick={() => navigate('/warmups/import')}>
            {t('warmup.import')}
          </Button>
          <Button icon={<Database size={18} />} onClick={() => navigate('/warmups/datasets')}>
            {t('datasets.title')}
          </Button>
        </div>
        <WarmupDrafts />
      </InstructorOnly>
      <AssignedStrip types={WARMUP_TYPES} />
      <WithCatalog>{(catalog) => <CatalogBrowser catalog={catalog} entries={visibleEntries(catalog, access).filter((e) => e.type === 'warmup')} sort={bySeries} />}</WithCatalog>
    </>
  );
}
