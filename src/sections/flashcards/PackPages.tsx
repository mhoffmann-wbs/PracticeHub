import { Download, ExternalLink, Pencil, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { NotFound } from '../../app/NotFound';
import { InstructorOnly } from '../../app/RequireInstructor';
import { usePageTitle } from '../../app/usePageTitle';
import { CatalogItem } from '../../catalog/CatalogItem';
import { useContentItem, useVocabulary } from '../../catalog/useCatalog';
import { cardsItemSchema, fromCardsItem, toCardsItem, type CardsItem } from '../../content/cards/model';
import type { Catalog, CatalogEntry } from '../../content/schema';
import { repoUrl, REPO } from '../../publish/config';
import { DeleteItemButton } from '../../publish/DeleteItemButton';
import { Button } from '../../ui/Button';
import { useConfirm } from '../../ui/Confirm';
import { Skeleton } from '../../ui/Skeleton';
import { Tag } from '../../ui/Tag';
import { ItemSharing } from '../batches/ItemSharing';
import { QuizHeader } from '../quizzes/QuizHeader';
import { ItemReportButton } from '../reports/ReportButton';
import { AnkiExportButton } from './anki';
import { downloadPack } from './download';
import { packImageUrls } from './images';
import { deleteMyPack, getMyPack } from './local';
import { PackView } from './PackView';
import { useLibraryReview, useOwnReview } from './review';
import styles from './Flashcards.module.css';

/** A pack from the library (/flashcards/:id). */
export function CatalogPackPage() {
  const { id } = useParams();
  return <CatalogItem type="cards" id={id}>{(catalog, entry) => <CatalogPack key={entry.key} catalog={catalog} entry={entry} />}</CatalogItem>;
}

function CatalogPack({ catalog, entry }: { catalog: Catalog; entry: CatalogEntry }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  usePageTitle(entry.title);
  const vocab = useVocabulary(catalog);
  const item = useContentItem(catalog, entry, cardsItemSchema);
  const header = (
    <QuizHeader
      title={entry.title}
      description={entry.description}
      backTo="/flashcards"
      backLabel={t('cards.backToPacks')}
      tags={
        <>
          {entry.courses.map((c) => (
            <Tag key={c} color={`var(--course-${c}, var(--muted))`}>
              {vocab.courseName(c)}
            </Tag>
          ))}
          {entry.topics.map((topic) => (
            <Tag key={topic}>{vocab.topicName(topic)}</Tag>
          ))}
        </>
      }
      actions={
        <>
          {item.status === 'ready' && (
            <Button size="s" icon={<Download size={16} />} onClick={() => void downloadPack(fromCardsItem(item.item), packImageUrls(item.item))}>
              {t('cards.download')}
            </Button>
          )}
          {item.status === 'ready' && <AnkiExportButton item={item.item} />}
          <ItemReportButton entry={entry} />
          {item.status === 'ready' && <SourceLink item={item.item} />}
          <InstructorOnly>
            <Button size="s" icon={<Pencil size={16} />} onClick={() => navigate(`/flashcards/${entry.id}/edit`)}>
              {t('quiz.edit')}
            </Button>
            <DeleteItemButton catalog={catalog} entry={entry} />
            {entry.source && (
              <a className={styles.githubLink} href={repoUrl(`/tree/${REPO.base}/content/${entry.source.replace(/\/pack\.md$/, '')}`)} target="_blank" rel="noopener noreferrer">
                <ExternalLink size={14} aria-hidden="true" /> {t('publish.onGitHub')}
              </a>
            )}
          </InstructorOnly>
        </>
      }
      extra={
        <InstructorOnly>
          <ItemSharing catalog={catalog} entry={entry} />
        </InstructorOnly>
      }
    />
  );
  if (item.status === 'ready') return <LibraryPack item={item.item} header={header} />;
  return (
    <>
      {header}
      {item.status === 'loading' ? (
        <Skeleton lines={6} />
      ) : (
        <p role="alert">
          {t('cards.loadError')} <Button size="s" onClick={item.retry}>{t('catalog.retry')}</Button>
        </p>
      )}
    </>
  );
}

/** Where an imported pack came from. */
function SourceLink({ item }: { item: CardsItem }) {
  const { t } = useTranslation();
  if (!item.importedFrom) return null;
  return (
    <a className={styles.githubLink} href={item.importedFrom.url} target="_blank" rel="noopener noreferrer">
      <ExternalLink size={14} aria-hidden="true" /> {t('cards.importedFrom')}
    </a>
  );
}

function LibraryPack({ item, header }: { item: CardsItem; header: React.ReactNode }) {
  const store = useLibraryReview(item);
  return <PackView item={item} store={store} header={header} />;
}

/** One of the student's own packs (/flashcards/mine/:packId), kept in this browser. */
export function OwnPackPage() {
  const { packId = '' } = useParams();
  const mine = useMemo(() => getMyPack(packId), [packId]);
  if (!mine) return <NotFound />;
  return <OwnPack id={packId} item={toCardsItem(mine.pack, `own:${packId}`, mine.pack.meta.lang ?? 'en')} />;
}

function OwnPack({ id, item }: { id: string; item: CardsItem }) {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const navigate = useNavigate();
  usePageTitle(item.title);
  const store = useOwnReview(id);
  const header = (
    <QuizHeader
      title={item.title}
      description={item.description}
      backTo="/flashcards?tab=mine"
      backLabel={t('cards.backToPacks')}
      actions={
        <>
          <Button size="s" icon={<Pencil size={16} />} onClick={() => navigate(`/flashcards/mine/${id}/edit`)}>
            {t('quiz.edit')}
          </Button>
          <Button size="s" icon={<Download size={16} />} onClick={() => void downloadPack(fromCardsItem(item))}>
            {t('cards.download')}
          </Button>
          <AnkiExportButton item={item} />
          <SourceLink item={item} />
          <Button
            size="s"
            variant="ghost"
            icon={<Trash2 size={16} />}
            onClick={async () => {
              if (!(await confirm(t('cards.confirmDelete', { title: item.title }), { confirmLabel: t('ui.delete'), danger: true }))) return;
              deleteMyPack(id);
              navigate('/flashcards?tab=mine');
            }}
          >
            {t('quiz.delete')}
          </Button>
        </>
      }
    />
  );
  return <PackView item={item} store={store} header={header} />;
}
