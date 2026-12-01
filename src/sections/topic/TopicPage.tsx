import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { NotFound } from '../../app/NotFound';
import { usePageTitle } from '../../app/usePageTitle';
import { CatalogBrowser } from '../../catalog/CatalogBrowser';
import { compareEntries } from '../../catalog/search';
import { useContentAccess, visibleEntries } from '../../catalog/access';
import { useVocabulary } from '../../catalog/useCatalog';
import { WithCatalog } from '../../catalog/WithCatalog';
import type { Catalog } from '../../content/schema';
import { Tag } from '../../ui/Tag';
import styles from './TopicPage.module.css';

export function TopicPage() {
  const { topicId } = useParams();
  return (
    <WithCatalog>
      {(catalog) => (catalog.topics.some((tp) => tp.id === topicId) ? <TopicView catalog={catalog} topicId={topicId!} /> : <NotFound />)}
    </WithCatalog>
  );
}

function TopicView({ catalog, topicId }: { catalog: Catalog; topicId: string }) {
  const { t } = useTranslation();
  const vocab = useVocabulary(catalog);
  const topic = vocab.topics.find((tp) => tp.id === topicId)!;
  const access = useContentAccess();
  usePageTitle(topic.name);

  return (
    <>
      <p className={styles.eyebrow}>{t('topic.eyebrow')}</p>
      <h1>{topic.name}</h1>
      <div className={styles.courses}>
        {topic.courses.map((c) => (
          <Tag key={c} color={`var(--course-${c}, var(--muted))`}>
            {vocab.courseName(c)}
          </Tag>
        ))}
      </div>
      <CatalogBrowser
        catalog={catalog}
        entries={visibleEntries(catalog, access).filter((e) => e.topics.includes(topicId))}
        filters={['type', 'course', 'lang']}
        sort={compareEntries}
        showType
      />
    </>
  );
}
