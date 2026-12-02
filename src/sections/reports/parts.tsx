import { useTranslation } from 'react-i18next';
import { WHOLE_ITEM, type Report } from '../../data/reportModel';
import { repoUrl } from '../../publish/config';
import { formatRelative } from '../../ui/format';
import { Tag } from '../../ui/Tag';
import styles from './Reports.module.css';

const STATUS_COLORS = { open: 'var(--warn)', fixed: 'var(--good)', wontfix: 'var(--muted)' } as const;

export function StatusTag({ report }: { report: Report }) {
  const { t } = useTranslation();
  return <Tag color={STATUS_COLORS[report.status]}>{t(`reports.statusName.${report.status}`)}</Tag>;
}

/** What was reported: the question or card, the category, when, and the message. */
export function ReportMeta({ report }: { report: Report }) {
  const { t, i18n } = useTranslation();
  return (
    <>
      {report.excerpt && <p className={styles.excerpt}>{report.excerpt}</p>}
      <p className={styles.meta}>
        {report.itemId === WHOLE_ITEM && <Tag>{t('reports.wholeItem')}</Tag>}
        <Tag>{t(`reports.category.${report.category}`)}</Tag>
        <StatusTag report={report} />
        {report.status === 'open' && report.pull !== null && (
          <a href={repoUrl(`/pull/${report.pull}`)} target="_blank" rel="noopener noreferrer" className={styles.pullLink}>
            {t('reports.fixInReview', { number: report.pull })}
          </a>
        )}
        {report.createdAt !== null && <span className={styles.muted}>{formatRelative(new Date(report.createdAt), i18n.language)}</span>}
      </p>
      {report.message && <p className={styles.message}>{report.message}</p>}
    </>
  );
}
