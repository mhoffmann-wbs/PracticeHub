import { ArrowLeft, ExternalLink } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { NotFound } from '../../../app/NotFound';
import { RequireInstructor } from '../../../app/RequireInstructor';
import { useContentTypes } from '../../../app/SectionsContext';
import { usePageTitle } from '../../../app/usePageTitle';
import { formatDateTime } from '../../../catalog/assignmentText';
import { WithCatalog } from '../../../catalog/WithCatalog';
import type { Catalog, CatalogEntry } from '../../../content/schema';
import { useBatch } from '../../../data/batches';
import { useBatchStudents, useItemDetail, type BatchStudent } from '../../../data/dashboard';
import type { Batch } from '../../../data/schemas';
import type { ContentDashboard } from '../../../app/dashboard';
import { Card } from '../../../ui/Card';
import { Skeleton } from '../../../ui/Skeleton';
import { formatDuration } from '../../../ui/format';
import { useContentDashboard } from './useDashboard';
import styles from './Dashboard.module.css';
import { PersonName } from '../../../ui/PersonName';

// One item across a batch: who opened and finished it, and what its type adds (per-question
// results for quizzes, hardest cards, struggling tasks). Reads the students' item documents.

export function ItemPage() {
  const { batchId = '', key = '' } = useParams();
  return (
    <RequireInstructor>
      <WithCatalog>{(catalog) => <Loader catalog={catalog} batchId={batchId} contentKey={decodeURIComponent(key)} />}</WithCatalog>
    </RequireInstructor>
  );
}

function Loader({ catalog, batchId, contentKey }: { catalog: Catalog; batchId: string; contentKey: string }) {
  const { t } = useTranslation();
  const batch = useBatch(batchId);
  const [students] = useBatchStudents(batchId);
  const entry = catalog.entries.find((e) => e.key === contentKey);
  const dashboard = useContentDashboard(entry?.type ?? '');
  if (!entry || batch.status === 'error' || (batch.status === 'ready' && !batch.data)) return <NotFound />;
  if (students.status === 'error') return <p role="alert">{t('dashboard.loadError')}</p>;
  if (batch.status !== 'ready' || students.status !== 'ready' || !dashboard.loaded) return <Skeleton lines={10} />;
  return <Item catalog={catalog} batch={batch.data!} entry={entry} students={students.data.students} parts={dashboard.parts} />;
}

function Item({ catalog, batch, entry, students, parts }: { catalog: Catalog; batch: Batch; entry: CatalogEntry; students: BatchStudent[]; parts?: ContentDashboard }) {
  const { t, i18n } = useTranslation();
  usePageTitle(entry.title);
  const contentTypes = useContentTypes();
  const type = contentTypes[entry.type];
  const [detail] = useItemDetail(
    entry.key,
    students.map((s) => s.uid),
    parts?.attempts ?? false,
  );
  const Insights = parts?.ItemInsights;
  const sorted = [...students].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <Link to={`/batches/${batch.id}`} className={styles.back}>
        <ArrowLeft size={16} aria-hidden="true" /> {batch.name}
      </Link>
      <h1>{entry.title}</h1>
      <p className={styles.muted}>
        {type ? t(type.labelKey) : entry.type}
        {type && (
          <>
            {' · '}
            <Link to={type.href(entry.id)}>
              {t('dashboard.itemPage.open')} <ExternalLink size={12} aria-hidden="true" />
            </Link>
          </>
        )}
      </p>
      {detail.status === 'error' && <p role="alert">{t('dashboard.loadError')}</p>}
      {detail.status === 'loading' && <Skeleton lines={8} />}
      {detail.status === 'ready' && (
        <>
          {Insights && (
            <Card as="section" aria-label={t('dashboard.itemPage.insights')} className={styles.card}>
              <Insights catalog={catalog} entry={entry} students={students} progress={detail.data.progress} attempts={detail.data.attempts} />
            </Card>
          )}
          <Card as="section" aria-labelledby="item-students" className={styles.card}>
            <h2 id="item-students">{t('dashboard.itemPage.students', { opened: Object.keys(detail.data.progress).length, total: students.length })}</h2>
            <div className={styles.tableScroll}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">{t('account.displayName')}</th>
                    <th scope="col">{t('dashboard.completion')}</th>
                    <th scope="col">{t('dashboard.score')}</th>
                    <th scope="col">{t('progress.time')}</th>
                    <th scope="col">{t('progress.lastActive')}</th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((s) => {
                    const p = detail.data.progress[s.uid];
                    return (
                      <tr key={s.uid}>
                        <th scope="row">
                          <Link to={`/batches/${batch.id}/students/${s.uid}`}>
                            <PersonName name={s.name} guest={s.guest} />
                          </Link>
                        </th>
                        <td data-number>{p ? (p.completedAt ? `✓ ${p.percent} %` : `${p.percent} %`) : <span className={styles.muted}>{t('dashboard.notStarted')}</span>}</td>
                        <td data-number>{p?.score !== undefined && p.maxScore ? t('dashboard.scoreOf', { score: p.score, max: p.maxScore }) : '–'}</td>
                        <td data-number>{p ? formatDuration(p.timeSpentSec, t) : ''}</td>
                        <td>{p?.lastActiveAt ? formatDateTime(p.lastActiveAt.toMillis(), i18n.language) : ''}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </>
  );
}
