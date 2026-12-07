import { ArrowLeft, ExternalLink, Pencil } from 'lucide-react';
import { InstructorOnly } from '../../app/RequireInstructor';
import { repoUrl, REPO } from '../../publish/config';
import { DeleteItemButton } from '../../publish/DeleteItemButton';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { usePageTitle } from '../../app/usePageTitle';
import { CatalogItem } from '../../catalog/CatalogItem';
import { useContentItem, useVocabulary } from '../../catalog/useCatalog';
import type { Catalog, CatalogEntry } from '../../content/schema';
import { materialItemSchema } from '../../content/types/materialItem';
import { ItemSharing } from '../batches/ItemSharing';
import { Button } from '../../ui/Button';
import { MarkdownHtml } from '../../ui/Markdown';
import { ItemReportButton } from '../reports/ReportButton';
import { renderMarkdownDocument, type TocEntry } from '../../ui/renderMarkdown';
import { Skeleton } from '../../ui/Skeleton';
import { Tag } from '../../ui/Tag';
import styles from './MaterialPage.module.css';

export function MaterialPage() {
  const { id } = useParams();
  return (
    <CatalogItem type="material" id={id}>
      {(catalog, entry) => <MaterialView key={entry.key} catalog={catalog} entry={entry} />}
    </CatalogItem>
  );
}

function MaterialView({ catalog, entry }: { catalog: Catalog; entry: CatalogEntry }) {
  const { t } = useTranslation();
  const vocab = useVocabulary(catalog);
  const item = useContentItem(catalog, entry, materialItemSchema);
  usePageTitle(entry.title);
  const doc = useMemo(() => (item.status === 'ready' ? renderMarkdownDocument(item.item.body) : undefined), [item]);

  return (
    <article lang={entry.lang}>
      <Link to="/material" className={styles.back}>
        <ArrowLeft size={16} aria-hidden="true" />
        {t('material.back')}
      </Link>
      <div className={styles.titleRow}>
        <h1>{entry.title}</h1>
        <InstructorOnly>
          <span className={styles.instructorActions}>
            <Link to={`/material/${entry.id}/edit`} className={styles.editLink}>
              <Pencil size={16} aria-hidden="true" /> {t('quiz.edit')}
            </Link>
            <DeleteItemButton catalog={catalog} entry={entry} />
            {entry.source && (
              <a href={repoUrl(`/blob/${REPO.base}/content/${entry.source}`)} target="_blank" rel="noopener noreferrer" className={styles.editLink}>
                <ExternalLink size={14} aria-hidden="true" /> {t('publish.onGitHub')}
              </a>
            )}
          </span>
        </InstructorOnly>
      </div>
      {entry.description && <p className="lead">{entry.description}</p>}
      <div className={styles.tags}>
        {entry.courses.map((c) => (
          <Tag key={c} color={`var(--course-${c}, var(--muted))`}>
            {vocab.courseName(c)}
          </Tag>
        ))}
        {entry.topics.map((topic) => (
          <Link key={topic} to={`/topic/${topic}`} className={styles.topicLink}>
            <Tag>{vocab.topicName(topic)}</Tag>
          </Link>
        ))}
      </div>
      <InstructorOnly>
        <ItemSharing catalog={catalog} entry={entry} />
      </InstructorOnly>

      {item.status === 'loading' && <Skeleton lines={8} />}
      {item.status === 'error' && (
        <p role="alert">
          {t('material.loadError')} <Button size="s" onClick={item.retry}>{t('catalog.retry')}</Button>
        </p>
      )}
      {doc && (
        <div className={styles.layout}>
          <div className={styles.body}>
            <MarkdownHtml html={doc.html} />
          </div>
          {doc.toc.length >= 2 && <Toc entries={doc.toc} />}
        </div>
      )}
      {doc && (
        <div className={styles.report}>
          <ItemReportButton entry={entry} />
        </div>
      )}
    </article>
  );
}

// Buttons rather than #anchors: with hash routing, a fragment link would be read as a route.
function Toc({ entries }: { entries: TocEntry[] }) {
  const { t } = useTranslation();
  return (
    <nav className={styles.toc} aria-label={t('material.onThisPage')}>
      <h2>{t('material.onThisPage')}</h2>
      <ul>
        {entries.map((e) => (
          <li key={e.id} data-level={e.level}>
            <button type="button" onClick={() => document.getElementById(e.id)?.scrollIntoView({ behavior: 'smooth' })}>
              {e.text}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
