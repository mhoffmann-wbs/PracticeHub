import { Lock } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { NotFound } from '../app/NotFound';
import { usePageTitle } from '../app/usePageTitle';
import type { Catalog, CatalogEntry } from '../content/schema';
import { EmptyState } from '../ui/EmptyState';
import { Skeleton } from '../ui/Skeleton';
import { findEntry, useContentAccess } from './access';
import { WithCatalog } from './WithCatalog';

/** The page of one catalog item: not found, not shared with the student, or `children`. */
export function CatalogItem({ type, id, children }: { type: string; id: string | undefined; children: (catalog: Catalog, entry: CatalogEntry) => ReactNode }) {
  const access = useContentAccess();
  return (
    <WithCatalog>
      {(catalog) => {
        const found = findEntry(catalog, access, type, id);
        if (found.status === 'found') return children(catalog, found.entry);
        if (found.status === 'loading') return <Skeleton lines={6} height={18} />;
        return found.status === 'notShared' ? <NotShared /> : <NotFound />;
      }}
    </WithCatalog>
  );
}

function NotShared() {
  const { t } = useTranslation();
  usePageTitle(t('assign.notSharedTitle'));
  return (
    <EmptyState icon={<Lock size={28} />} title={t('assign.notSharedTitle')} headingLevel={1}>
      <p>{t('assign.notSharedHint')}</p>
    </EmptyState>
  );
}
