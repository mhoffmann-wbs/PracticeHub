import { useTranslation } from 'react-i18next';
import { useContentTypes } from '../../app/SectionsContext';
import { batchAccess, visibleEntries } from '../../catalog/access';
import type { Catalog } from '../../content/schema';
import type { Assignment } from '../../data/assignmentModel';
import { useSummaries } from '../../data/progress';
import type { Member } from '../../data/schemas';
import { Card } from '../../ui/Card';
import { formatDuration, formatRelative } from '../../ui/format';
import styles from './Batches.module.css';

/**
 * First instructor overview (step 4): per student, completed items per content type, practice
 * time and last activity, counting public items and what is shared with the batch. Reads one
 * summary document per student; step 12 adds the details.
 */
export function BatchProgress({ catalog, members, assignments }: { catalog: Catalog; members: Member[]; assignments: readonly Assignment[] }) {
  const { t, i18n } = useTranslation();
  const contentTypes = useContentTypes();
  const summaries = useSummaries(members.map((m) => m.uid));
  const entries = visibleEntries(catalog, batchAccess(assignments)).filter((e) => contentTypes[e.type]);
  const types = Object.values(contentTypes).filter((ct) => entries.some((e) => e.type === ct.type));

  return (
    <Card as="section" aria-labelledby="batch-progress-title" className={styles.progressCard}>
      <h2 id="batch-progress-title">{t('batchProgress.title')}</h2>
      {members.length === 0 ? (
        <p className={styles.muted}>{t('batch.noMembers')}</p>
      ) : (
        <div className={styles.tableScroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">{t('account.displayName')}</th>
                {types.map((ct) => (
                  <th scope="col" key={ct.type}>
                    {t(ct.labelKey)}
                  </th>
                ))}
                <th scope="col">{t('progress.time')}</th>
                <th scope="col">{t('progress.lastActive')}</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => {
                const summary = summaries[m.uid];
                return (
                  <tr key={m.uid}>
                    <th scope="row">{m.displayName}</th>
                    {types.map((ct) => {
                      const ofType = entries.filter((e) => e.type === ct.type);
                      const done = ofType.filter((e) => summary?.items[e.key]?.completed).length;
                      const started = ofType.filter((e) => summary?.items[e.key]).length;
                      return (
                        <td key={ct.type} title={t('batchProgress.cellHint', { done, started, total: ofType.length })}>
                          {summary ? `${done} / ${ofType.length}` : '…'}
                          {summary && started > done && <span className={styles.muted}> (+{started - done})</span>}
                        </td>
                      );
                    })}
                    <td>{summary ? formatDuration(summary.totalTimeSec, t) : '…'}</td>
                    <td>{summary?.lastActiveAt ? formatRelative(summary.lastActiveAt, i18n.language) : t('batchProgress.never')}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className={styles.muted}>{t('batchProgress.legend')}</p>
    </Card>
  );
}
