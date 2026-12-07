import { Lock, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { NotFound } from '../app/NotFound';
import { usePageTitle } from '../app/usePageTitle';
import { contentKey, type Catalog, type CatalogEntry } from '../content/schema';
import { EmptyState } from '../ui/EmptyState';
import { Skeleton } from '../ui/Skeleton';
import { findEntry, useContentAccess } from './access';
import { useFreshEntry } from './useCatalog';
import { WithCatalog } from './WithCatalog';

/** The page of one catalog item: not found, not shared with the student, or `children`. */
export function CatalogItem({ type, id, children }: { type: string; id: string | undefined; children: (catalog: Catalog, entry: CatalogEntry) => ReactNode }) {
  return <WithCatalog>{(catalog) => <Lookup catalog={catalog} type={type} id={id} render={children} />}</WithCatalog>;
}

function Lookup({ catalog, type, id, render }: { catalog: Catalog; type: string; id: string | undefined; render: (catalog: Catalog, entry: CatalogEntry) => ReactNode }) {
  const access = useContentAccess();
  // Published after the app was opened? Then the catalog is fetched again first.
  const fresh = useFreshEntry(catalog, id ? contentKey(type, id) : undefined);
  if (fresh.status === 'checking') return <Skeleton lines={6} height={18} />;
  const found = findEntry(catalog, access, type, id);
  if (found.status === 'found') return render(catalog, found.entry);
  if (found.status === 'loading') return <Skeleton lines={6} height={18} />;
  if (found.status === 'notShared') return <NotShared />;
  return id && catalog.deleted.includes(contentKey(type, id)) ? <Deleted /> : <NotFound />;
}

/** An old link to an item deleted from the library (step 41). */
function Deleted() {
  const { t } = useTranslation();
  usePageTitle(t('deleteItem.deletedTitle'));
  return (
    <EmptyState icon={<Trash2 size={28} />} title={t('deleteItem.deletedTitle')} headingLevel={1} action={<Link to="/">{t('notFound.home')}</Link>}>
      <p>{t('deleteItem.deletedHint')}</p>
    </EmptyState>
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
