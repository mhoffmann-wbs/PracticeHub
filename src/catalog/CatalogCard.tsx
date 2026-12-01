import { Pin } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { SectionContentType } from '../app/section';
import type { CatalogEntry } from '../content/schema';
import { Card } from '../ui/Card';
import { Tag } from '../ui/Tag';
import styles from './CatalogCard.module.css';
import type { Vocabulary } from './useCatalog';

export interface CatalogCardProps {
  entry: CatalogEntry;
  contentType: SectionContentType;
  vocab: Vocabulary;
  showType?: boolean;
}

export function CatalogCard({ entry, contentType, vocab, showType }: CatalogCardProps) {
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
