import { CircleCheck, Clock, PlayCircle, TrendingUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { isTracked } from '../../app/section';
import { useContentTypes } from '../../app/SectionsContext';
import { usePageTitle } from '../../app/usePageTitle';
import { useContentAccess, visibleEntries } from '../../catalog/access';
import { WithCatalog } from '../../catalog/WithCatalog';
import type { Catalog } from '../../content/schema';
import { useProgressSummary } from '../../data/progress';
import { statusOf } from '../../data/progressSchemas';
import { useSession } from '../../data/session';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { formatDuration, formatRelative } from '../../ui/format';
import { ProgressBar } from '../../ui/Progress';
import { Skeleton } from '../../ui/Skeleton';
import styles from './ProgressPage.module.css';

export function ProgressPage() {
  const { t } = useTranslation();
  usePageTitle(t('nav.progress'));
  const session = useSession();
  if (session.status === 'disabled') {
    return (
      <EmptyState icon={<TrendingUp size={28} />} title={t('nav.progress')} headingLevel={1}>
        <p>{t('progress.needsAccount')}</p>
      </EmptyState>
    );
  }
  return <WithCatalog>{(catalog) => <ProgressView catalog={catalog} />}</WithCatalog>;
}

function ProgressView({ catalog }: { catalog: Catalog }) {
  const { t, i18n } = useTranslation();
  const contentTypes = useContentTypes();
  const { loaded, summary } = useProgressSummary();
  const access = useContentAccess();
  const entries = visibleEntries(catalog, access).filter((e) => isTracked(contentTypes, e.type));
  const started = entries.filter((e) => summary.items[e.key]);
  const done = started.filter((e) => summary.items[e.key]?.completed);

  if (!loaded) return <Skeleton lines={6} height={20} />;

  const types = Object.values(contentTypes).filter((ct) => entries.some((e) => e.type === ct.type));
  const lastActive = summary.lastActiveAt;

  return (
    <>
      <h1>{t('progress.title')}</h1>
      <ul className={styles.stats}>
        <Stat icon={<PlayCircle size={20} />} label={t('progress.started')} value={String(started.length)} />
        <Stat icon={<CircleCheck size={20} />} label={t('progress.completed')} value={`${done.length} / ${entries.length}`} />
        <Stat icon={<Clock size={20} />} label={t('progress.time')} value={formatDuration(summary.totalTimeSec, t)} />
        <Stat icon={<TrendingUp size={20} />} label={t('progress.lastActive')} value={lastActive ? formatRelative(lastActive, i18n.language) : '–'} />
      </ul>

      {started.length === 0 ? (
        <EmptyState icon={<PlayCircle size={28} />} title={t('progress.nothingYet')}>
          <p>{t('progress.nothingYetHint')}</p>
        </EmptyState>
      ) : (
        types.map((ct) => {
          const ofType = entries.filter((e) => e.type === ct.type);
          const rows = ofType
            .filter((e) => summary.items[e.key])
            .sort((a, b) => (summary.items[b.key]?.lastActiveAt?.toMillis() ?? 0) - (summary.items[a.key]?.lastActiveAt?.toMillis() ?? 0));
          const doneCount = ofType.filter((e) => summary.items[e.key]?.completed).length;
          return (
            <Card as="section" key={ct.type} className={styles.group} aria-labelledby={`progress-${ct.type}`}>
              <header className={styles.groupHeader}>
                <h2 id={`progress-${ct.type}`}>
                  <ct.icon size={20} aria-hidden="true" /> {t(ct.labelKey)}
                </h2>
                <span className={styles.muted}>{t('progress.doneOf', { done: doneCount, total: ofType.length })}</span>
                <Link to={ct.listHref} className={styles.browse}>
                  {t('progress.browseAll')}
                </Link>
              </header>
              {rows.length === 0 ? (
                <p className={styles.muted}>{t('progress.noneOfType')}</p>
              ) : (
                <ul className={styles.rows}>
                  {rows.map((e) => {
                    const record = summary.items[e.key]!;
                    const status = statusOf(record);
                    const percent = status === 'done' ? 100 : record.percent;
                    return (
                      <li key={e.key} className={styles.row}>
                        <Link to={ct.href(e.id)} className={styles.title}>
                          {e.title}
                        </Link>
                        <div className={styles.bar}>
                          <ProgressBar value={percent} label={e.title} />
                        </div>
                        <span className={styles.status} data-status={status}>
                          {status === 'done' ? t('progress.status.done') : t('progress.status.inProgressPercent', { percent })}
                        </span>
                        <span className={styles.muted}>{formatDuration(record.timeSpentSec, t)}</span>
                        <span className={styles.muted}>{record.lastActiveAt ? formatRelative(record.lastActiveAt.toDate(), i18n.language) : ''}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          );
        })
      )}
    </>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <li className={styles.stat}>
      <span className={styles.statIcon} aria-hidden="true">
        {icon}
      </span>
      <span className={styles.statValue}>{value}</span>
      <span className={styles.statLabel}>{label}</span>
    </li>
  );
}
