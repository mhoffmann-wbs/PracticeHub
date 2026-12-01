import { CloudOff } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Catalog } from '../content/schema';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';
import { Skeleton } from '../ui/Skeleton';
import { useCatalog } from './useCatalog';

/** Renders `children` once the catalog is available, with loading and error states. */
export function WithCatalog({ children }: { children: (catalog: Catalog) => ReactNode }) {
  const { t } = useTranslation();
  const state = useCatalog();
  if (state.status === 'ready') return <>{children(state.catalog)}</>;
  if (state.status === 'loading') return <Skeleton lines={6} height={18} />;
  return (
    <EmptyState icon={<CloudOff size={28} />} title={t('catalog.loadError')} action={<Button onClick={state.retry}>{t('catalog.retry')}</Button>}>
      <p>{t('catalog.loadErrorHint')}</p>
    </EmptyState>
  );
}
