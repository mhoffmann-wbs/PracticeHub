import { Plus, Users } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { usePageTitle } from '../../app/usePageTitle';
import { useVocabulary } from '../../catalog/useCatalog';
import { WithCatalog } from '../../catalog/WithCatalog';
import type { Catalog } from '../../content/schema';
import { createBatch, useAllBatches } from '../../data/batches';
import type { Batch } from '../../data/schemas';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { Skeleton } from '../../ui/Skeleton';
import { Tag } from '../../ui/Tag';
import { BatchForm } from './BatchForm';
import styles from './Batches.module.css';
import { RequireInstructor } from '../../app/RequireInstructor';

export function BatchListPage() {
  const { t } = useTranslation();
  usePageTitle(t('nav.batches'));
  return (
    <RequireInstructor>
      <WithCatalog>{(catalog) => <BatchList catalog={catalog} />}</WithCatalog>
    </RequireInstructor>
  );
}

function BatchList({ catalog }: { catalog: Catalog }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const batches = useAllBatches();
  const [creating, setCreating] = useState(false);

  return (
    <>
      <div className={styles.header}>
        <h1>{t('nav.batches')}</h1>
        <Button variant="primary" icon={<Plus size={18} />} onClick={() => setCreating(true)}>
          {t('batch.new')}
        </Button>
      </div>
      {batches.status === 'loading' && <Skeleton lines={4} height={20} />}
      {batches.status === 'error' && <p role="alert">{t('errors.unknown')}</p>}
      {batches.status === 'ready' &&
        (batches.data.length === 0 ? (
          <EmptyState icon={<Users size={28} />} title={t('batch.noneYet')}>
            <p>{t('batch.noneYetHint')}</p>
          </EmptyState>
        ) : (
          <>
            <BatchGroup catalog={catalog} batches={batches.data.filter((b) => !b.archived)} />
            {batches.data.some((b) => b.archived) && (
              <>
                <h2 className={styles.groupTitle}>{t('batch.archivedGroup')}</h2>
                <BatchGroup catalog={catalog} batches={batches.data.filter((b) => b.archived)} />
              </>
            )}
          </>
        ))}
      {creating && (
        <BatchForm
          catalog={catalog}
          title={t('batch.new')}
          submitLabel={t('batch.create')}
          onClose={() => setCreating(false)}
          onSubmit={async (input) => navigate(`/batches/${await createBatch(input)}/manage`)}
        />
      )}
    </>
  );
}

function BatchGroup({ catalog, batches }: { catalog: Catalog; batches: Batch[] }) {
  const vocab = useVocabulary(catalog);
  return (
    <ul className={styles.grid}>
      {batches.map((b) => (
        <Card as="li" interactive key={b.id} className={styles.batchCard}>
          <h3>
            <Link to={`/batches/${b.id}`}>{b.name}</Link>
          </h3>
          <div>
            <Tag color={`var(--course-${b.course}, var(--muted))`}>{vocab.courseName(b.course)}</Tag>
          </div>
          {(b.startDate || b.endDate) && (
            <p className={styles.muted}>
              {b.startDate ?? '…'} – {b.endDate ?? '…'}
            </p>
          )}
        </Card>
      ))}
    </ul>
  );
}
