import { Check } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { usePageTitle } from '../../app/usePageTitle';
import { useContentAccess, visibleEntries } from '../../catalog/access';
import { useContentItem } from '../../catalog/useCatalog';
import { WithCatalog } from '../../catalog/WithCatalog';
import { cardsItemSchema, type CardsItem } from '../../content/cards/model';
import type { Catalog, CatalogEntry } from '../../content/schema';
import { useProgressSummary } from '../../data/progress';
import { EmptyState } from '../../ui/EmptyState';
import { Skeleton } from '../../ui/Skeleton';
import { Study, type StudySource } from './PackView';
import { allCardIds, useLibraryReview } from './review';

/** Every card due now, across the student's library packs (/flashcards/due, "Study all due" on Today). */
export function DuePage() {
  const { t } = useTranslation();
  usePageTitle(t('cards.allDue'));
  return <WithCatalog>{(catalog) => <AllDue catalog={catalog} />}</WithCatalog>;
}

function AllDue({ catalog }: { catalog: Catalog }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const access = useContentAccess();
  const { loaded, summary } = useProgressSummary();
  const [now] = useState(() => Date.now());
  // The packs are chosen once, so a pack doesn't drop out while its last cards are studied.
  const [list, setList] = useState<CatalogEntry[]>();
  if (!list && loaded && !access.loading) {
    setList(
      visibleEntries(catalog, access).filter((e) => {
        const progress = e.type === 'cards' ? summary.items[e.key] : undefined;
        return progress && progress.nextDueAt !== null && (progress.nextDueAt === undefined || progress.nextDueAt <= now);
      }),
    );
  }
  const [sources, setSources] = useState<Record<string, StudySource | null>>({});
  const allLoaded = list !== undefined && list.every((e) => e.key in sources);
  const ordered = useMemo(() => (allLoaded ? list.flatMap((e) => sources[e.key] ?? []) : []), [allLoaded, list, sources]);

  if (list && !list.length) {
    return (
      <EmptyState headingLevel={1} icon={<Check size={28} />} title={t('cards.nothingDueAnywhere')} action={<Link to="/flashcards">{t('cards.backToPacks')}</Link>}>
        <p>{t('cards.nothingDueAnywhereHint')}</p>
      </EmptyState>
    );
  }
  return (
    <>
      {list?.map((entry) => (
        <PackSource key={entry.key} catalog={catalog} entry={entry} onReady={(source) => setSources((s) => ({ ...s, [entry.key]: source }))} />
      ))}
      {allLoaded ? <Study title={t('cards.allDue')} sources={ordered} onDone={() => navigate('/')} doneLabel={t('cards.backToToday')} /> : <Skeleton lines={6} height={20} />}
    </>
  );
}

/** Loads one pack and its review state, and hands them up (null if the pack can't be loaded). */
function PackSource({ catalog, entry, onReady }: { catalog: Catalog; entry: CatalogEntry; onReady: (source: StudySource | null) => void }) {
  const item = useContentItem(catalog, entry, cardsItemSchema);
  const failed = item.status === 'error';
  useEffect(() => {
    if (failed) onReady(null);
  }, [failed]); // eslint-disable-line react-hooks/exhaustive-deps
  return item.status === 'ready' ? <PackStore item={item.item} onReady={onReady} /> : null;
}

function PackStore({ item, onReady }: { item: CardsItem; onReady: (source: StudySource) => void }) {
  const store = useLibraryReview(item, { trackTime: false });
  const { loaded, states, update } = store;
  useEffect(() => {
    if (loaded) onReady({ item, ids: allCardIds(item), store: { loaded, states, update }, newPerDay: 0 });
  }, [item, loaded, states, update]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
