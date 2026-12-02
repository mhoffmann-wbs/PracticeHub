import { Flag } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useContentTypes } from '../../app/SectionsContext';
import { usePageTitle } from '../../app/usePageTitle';
import { useCatalog } from '../../catalog/useCatalog';
import { isAnswered } from '../../data/reportModel';
import { useSession } from '../../data/session';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { Skeleton } from '../../ui/Skeleton';
import { ReportMeta } from './parts';
import styles from './Reports.module.css';
import { markReportsSeen, useReportsSeenAt } from './seen';

/** The problems the user reported, with the instructors' answers; answers since the last visit stand out. */
export function MyReportsPage() {
  const { t } = useTranslation();
  usePageTitle(t('reports.mineTitle'));
  const session = useSession();
  const signedIn = session.status === 'signedIn' ? session : undefined;
  const catalog = useCatalog();
  const contentTypes = useContentTypes();
  const seenAt = useReportsSeenAt(signedIn?.user.uid);
  // What was new when the page opened stays highlighted while it's open.
  const [newSince] = useState(seenAt);
  const reports = signedIn?.reports;
  const uid = signedIn?.user.uid;

  useEffect(() => {
    if (uid && reports) markReportsSeen(uid);
  }, [uid, reports]);

  if (!signedIn) return <EmptyState icon={<Flag size={28} />} title={t('reports.mineTitle')} headingLevel={1} />;
  return (
    <>
      <h1>{t('reports.mineTitle')}</h1>
      <p className={styles.muted}>{t('reports.mineIntro')}</p>
      {!reports && <Skeleton lines={3} height={20} />}
      {reports?.length === 0 && <EmptyState icon={<Flag size={28} />} title={t('reports.mineNone')} />}
      {reports && reports.length > 0 && (
        <ul className={styles.list}>
          {reports.map((r) => {
            const entry = catalog.status === 'ready' ? catalog.catalog.entries.find((e) => e.key === r.contentKey) : undefined;
            const type = entry && contentTypes[entry.type];
            const fresh = isAnswered(r) && (r.updatedAt ?? 0) > newSince;
            return (
              <li key={r.id}>
                <Card className={styles.mine} data-new={fresh || undefined}>
                  <h2 className={styles.groupTitle}>
                    {entry && type ? <Link to={type.href(entry.id)}>{entry.title}</Link> : (entry?.title ?? r.contentKey)}
                    {fresh && <span className={styles.newMark}>{t('reports.newAnswer')}</span>}
                  </h2>
                  <ReportMeta report={r} />
                  {r.reply && (
                    <blockquote className={styles.reply}>
                      <strong>{t('reports.instructorReply')}</strong> {r.reply}
                    </blockquote>
                  )}
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
