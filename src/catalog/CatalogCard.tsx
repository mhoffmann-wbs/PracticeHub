import { CalendarClock, CircleCheck, EyeOff, Pin } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { SectionContentType } from '../app/section';
import type { CatalogEntry } from '../content/schema';
import type { Assignment } from '../data/assignmentModel';
import { statusOf, type SummaryEntry } from '../data/progressSchemas';
import { Card } from '../ui/Card';
import { Tag } from '../ui/Tag';
import { describeAssignment } from './assignmentText';
import styles from './CatalogCard.module.css';
import type { Vocabulary } from './useCatalog';

export interface CatalogCardProps {
  entry: CatalogEntry;
  contentType: SectionContentType;
  vocab: Vocabulary;
  showType?: boolean;
  /** The signed-in student's progress on this item, if any. */
  progress?: SummaryEntry;
  /** The student's assignment for this item, if any. */
  assignment?: Assignment;
  /** Marks hidden items (instructors see them in lists). */
  markHidden?: boolean;
  /** The time the assignment's state is described for (open, closed, ...). */
  now?: number;
}

export function CatalogCard({ entry, contentType, vocab, showType, progress, assignment, markHidden, now = 0 }: CatalogCardProps) {
  const { t, i18n } = useTranslation();
  const TypeIcon = contentType.icon;
  return (
    <Card as="li" interactive className={styles.card}>
      <div className={styles.meta}>
        {showType && (
          <span className={styles.type}>
            <TypeIcon size={16} aria-hidden="true" />
            {t(contentType.labelKey)}
          </span>
        )}
        {entry.pinned && (
          <span className={styles.pinned}>
            <Pin size={14} aria-hidden="true" />
            {t('catalog.pinned')}
          </span>
        )}
        {assignment && (
          <span className={styles.assigned}>
            <CalendarClock size={14} aria-hidden="true" />
            {describeAssignment(assignment, t, i18n.language, now)}
          </span>
        )}
        {markHidden && entry.visibility === 'hidden' && (
          <span className={styles.hidden}>
            <EyeOff size={14} aria-hidden="true" />
            {t('assign.hidden')}
          </span>
        )}
        <ProgressBadge progress={progress} />
        {entry.lang !== i18n.language && (
          <span className={styles.lang} title={t(`language.${entry.lang}`)}>
            {entry.lang.toUpperCase()}
          </span>
        )}
      </div>
      <h3 className={styles.title}>
        <Link to={contentType.href(entry.id)}>{entry.title}</Link>
      </h3>
      {entry.description && <p className={styles.description}>{entry.description}</p>}
      {entry.count !== undefined && (
        <p className={styles.size}>
          {t(`catalog.count.${entry.type}`, { count: entry.count, defaultValue: '' })}
          {entry.minutes !== undefined && ` · ${t('catalog.minutes', { count: entry.minutes })}`}
        </p>
      )}
      <div className={styles.tags}>
        {entry.courses.map((id) => (
          <Tag key={id} color={`var(--course-${id}, var(--muted))`}>
            {vocab.courseName(id)}
          </Tag>
        ))}
        {entry.topics.map((id) => (
          <Tag key={id}>{vocab.topicName(id)}</Tag>
        ))}
      </div>
    </Card>
  );
}

function ProgressBadge({ progress }: { progress?: SummaryEntry }) {
  const { t } = useTranslation();
  const status = statusOf(progress);
  if (status === 'notStarted') return null;
  return (
    <span className={styles.progress} data-status={status}>
      {status === 'done' ? (
        <>
          <CircleCheck size={14} aria-hidden="true" />
          {t('progress.status.done')}
        </>
      ) : (
        t('progress.status.inProgressPercent', { percent: progress?.percent ?? 0 })
      )}
    </span>
  );
}
