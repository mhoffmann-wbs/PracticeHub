import type { TFunction } from 'i18next';
import { ArrowLeft, ArrowRight, BookOpen, Check, Eye, FlipHorizontal, GraduationCap, List, Shuffle } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { z } from 'zod';
import type { CardsItem } from '../../content/cards/model';
import { readStored, writeStored } from '../../lib/storage';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Checkbox } from '../../ui/Field';
import { Markdown } from '../../ui/Markdown';
import { CardList } from './CardList';
import { FlipCard } from './FlipCard';
import { packImages } from './images';
import { ProgressBar } from '../../ui/Progress';
import { Skeleton } from '../../ui/Skeleton';
import { formatRelative } from '../../ui/format';
import { useNow } from '../../ui/useNow';
import { ReportButton } from '../reports/ReportButton';
import type { ReviewStore } from './review';
import { mixedQueue, newToday, packStats, preview, rate, RATINGS, studyQueue, type QueuedCard, type Rating } from './srs';
import styles from './Flashcards.module.css';

type Mode = 'overview' | 'study' | 'browse' | 'list';
const MODES: readonly Mode[] = ['study', 'browse', 'list'];

/** A pack: overview with subtopic choice, spaced-repetition study, browsing and a list of the cards. The mode (and a listed subtopic) is in the URL. */
export function PackView({ item, store, header }: { item: CardsItem; store: ReviewStore; header: ReactNode }) {
  const [params, setParams] = useSearchParams();
  const mode = MODES.find((m) => m === params.get('mode')) ?? 'overview';
  const setMode = (next: Mode, subtopic?: string) => setParams(next === 'overview' ? {} : { mode: next, ...(subtopic ? { subtopic } : {}) });
  const [selected, setSelected] = useSelection(item);
  const ids = useMemo(() => item.subtopics.filter((s) => selected.includes(s.id)).flatMap((s) => s.cards.map((c) => c.id)), [item, selected]);

  if (!store.loaded) return <Skeleton lines={6} height={20} />;
  if (mode === 'study') return <Study title={item.title} sources={[{ item, ids, store }]} onDone={() => setMode('overview')} />;
  if (mode === 'browse') return <Browse item={item} ids={ids} store={store} onDone={() => setMode('overview')} />;
  if (mode === 'list') {
    const one = item.subtopics.find((s) => s.id === params.get('subtopic'));
    return <CardList item={item} subtopics={one ? [one.id] : selected} onDone={() => setMode('overview')} />;
  }
  return (
    <>
      {header}
      <Overview item={item} ids={ids} store={store} selected={selected} onSelect={setSelected} onMode={setMode} />
    </>
  );
}

const selectionKey = (key: string) => `cardSelection.${key}`;

/** The ticked subtopics, remembered per pack (all by default). */
function useSelection(item: CardsItem): [string[], (ids: string[]) => void] {
  const all = useMemo(() => item.subtopics.map((s) => s.id), [item]);
  const [selected, setSelected] = useState(() => {
    const saved = readStored(selectionKey(item.key), z.array(z.string()))?.filter((id) => all.includes(id));
    return saved?.length ? saved : all;
  });
  return [
    selected,
    (ids) => {
      setSelected(ids);
      writeStored(selectionKey(item.key), ids.length === all.length ? null : ids);
    },
  ];
}

function Overview({
  item,
  ids,
  store,
  selected,
  onSelect,
  onMode,
}: {
  item: CardsItem;
  ids: string[];
  store: ReviewStore;
  selected: string[];
  onSelect: (ids: string[]) => void;
  onMode: (mode: Mode, subtopic?: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const now = useNow(30_000);
  const all = item.subtopics.flatMap((s) => s.cards.map((c) => c.id));
  const total = packStats(all, store.states, now);
  const chosen = packStats(ids, store.states, now);
  const queue = studyQueue(ids, store.states, now, item.newPerDay);
  const fresh = queue.filter((id) => !store.states[id]?.v).length;
  const groups = [...new Set(item.subtopics.map((s) => s.group ?? ''))];

  return (
    <>
      {item.intro && <Markdown source={item.intro} images={packImages(item)} />}
      <Card as="section" aria-labelledby="pack-progress" className={styles.overview}>
        <h2 id="pack-progress" className="visually-hidden">
          {t('cards.progress')}
        </h2>
        <p>
          <strong>{t('cards.learned', { learned: total.learned, total: total.total })}</strong>
        </p>
        <ProgressBar value={total.total ? (total.learned / total.total) * 100 : 0} label={t('cards.learnedLabel')} />
        <p className={styles.muted}>{t('cards.learnedHint')}</p>
        <div className={styles.actions}>
          <Button variant="primary" icon={<GraduationCap size={18} />} disabled={!queue.length} onClick={() => onMode('study')}>
            {t('cards.study', { count: queue.length })}
          </Button>
          <Button icon={<BookOpen size={18} />} disabled={!ids.length} onClick={() => onMode('browse')}>
            {t('cards.browse')}
          </Button>
          <Button icon={<List size={18} />} disabled={!ids.length} onClick={() => onMode('list')}>
            {t('cards.list')}
          </Button>
        </div>
        <p className={styles.muted} role="status">
          {queue.length
            ? t('cards.queueSummary', { due: queue.length - fresh, fresh })
            : chosen.unseen && newToday(store.states, now) >= item.newPerDay
              ? t('cards.newLimitReached', { limit: item.newPerDay })
              : chosen.nextDue
                ? t('cards.nothingDueUntil', { when: formatRelative(new Date(chosen.nextDue), i18n.language, now) })
                : t('cards.nothingDue')}
        </p>
      </Card>

      <fieldset className={styles.subtopics}>
        <legend>{t('cards.subtopics')}</legend>
        <div className={styles.actions}>
          <Button size="s" variant="ghost" onClick={() => onSelect(item.subtopics.map((s) => s.id))}>
            {t('cards.selectAll')}
          </Button>
          <Button size="s" variant="ghost" onClick={() => onSelect([])}>
            {t('cards.selectNone')}
          </Button>
        </div>
        {groups.map((group) => (
          <div key={group || '-'} className={styles.group}>
            {group && <h3>{group}</h3>}
            {item.subtopics
              .filter((s) => (s.group ?? '') === group)
              .map((s) => {
                const stats = packStats(
                  s.cards.map((c) => c.id),
                  store.states,
                  now,
                );
                return (
                  <div key={s.id} className={styles.subtopicRow}>
                    <Checkbox
                      checked={selected.includes(s.id)}
                      onChange={(e) => onSelect(e.target.checked ? [...selected, s.id] : selected.filter((id) => id !== s.id))}
                      label={
                        <>
                          {s.title} <span className={styles.muted}>{t('cards.subtopicCount', { learned: stats.learned, total: stats.total })}</span>
                        </>
                      }
                    />
                    <Button size="s" variant="ghost" icon={<List size={16} />} aria-label={t('cards.listSubtopic', { subtopic: s.title })} onClick={() => onMode('list', s.id)}>
                      {t('cards.listCards')}
                    </Button>
                  </div>
                );
              })}
          </div>
        ))}
      </fieldset>
    </>
  );
}

const cardsById = (item: CardsItem) => new Map(item.subtopics.flatMap((s) => s.cards.map((c) => [c.id, { ...c, subtopic: s.title }] as const)));

/** How long until a card is due again, short ("10 min", "3 d"). */
export function formatInterval(ms: number, t: TFunction): string {
  const minutes = Math.max(1, Math.round(ms / 60_000));
  if (minutes < 60) return t('cards.interval.minutes', { count: minutes });
  const hours = Math.round(minutes / 60);
  if (hours < 24) return t('cards.interval.hours', { count: hours });
  const days = Math.round(hours / 24);
  if (days < 31) return t('cards.interval.days', { count: days });
  const months = Math.round(days / 30.4);
  return months < 12 ? t('cards.interval.months', { count: months }) : t('cards.interval.years', { count: Math.round((days / 365) * 10) / 10 });
}

/** Cards of one pack to study, with where their review state lives. */
export interface StudySource {
  item: CardsItem;
  ids: readonly string[];
  store: ReviewStore;
  /** New cards per day; the pack's own limit by default (0: due cards only). */
  newPerDay?: number;
}

/** Spaced-repetition study over one pack, or several (every card due). */
export function Study({ title, sources, onDone, doneLabel }: { title: string; sources: readonly StudySource[]; onDone: () => void; doneLabel?: string }) {
  const { t, i18n } = useTranslation();
  const tick = useNow(30_000);
  const [now, setNow] = useState(() => Date.now());
  const cards = useMemo(() => sources.map((s) => cardsById(s.item)), [sources]);
  // The time of the last rating, or the 30-second tick (learning cards come due meanwhile).
  const current = Math.max(now, tick);
  const queue = mixedQueue(
    sources.map((s) => ({ ids: s.ids, states: s.store.states, newPerDay: s.newPerDay ?? s.item.newPerDay })),
    current,
  );
  const [currentId, setCurrentId] = useState<QueuedCard>();
  const [flipped, setFlipped] = useState(false);
  const queued = (currentId && queue.find((q) => q.pack === currentId.pack && q.id === currentId.id)) || queue[0];
  const id = queued?.id;
  const source = queued ? sources[queued.pack] : undefined;
  const states = source?.store.states ?? {};
  const card = queued ? cards[queued.pack]?.get(queued.id) : undefined;
  const intervals = id ? preview(states[id], current) : undefined;
  const fresh = queue.filter((q) => !sources[q.pack]?.store.states[q.id]?.v).length;

  const rateCard = (rating: Rating) => {
    if (!id || !source) return;
    const at = Date.now();
    source.store.update(id, rate(states[id], rating, at));
    setNow(at);
    setCurrentId(undefined);
    setFlipped(false);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select') || e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.key === ' ' || e.key === 'Enter') && !flipped && card) {
        e.preventDefault();
        setCurrentId(queued);
        setFlipped(true);
      } else if (flipped && /^[1-4]$/.test(e.key)) rateCard(Number(e.key) as Rating);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const top = (
    <div className={styles.sessionBar}>
      <button type="button" className={styles.leave} onClick={onDone}>
        <ArrowLeft size={16} aria-hidden="true" /> {t('cards.stop')}
      </button>
      <h1 className={styles.sessionTitle}>{title}</h1>
      {card && <p className={styles.muted}>{t('cards.queueSummary', { due: queue.length - fresh, fresh })}</p>}
    </div>
  );

  if (!card) {
    const nextDues = sources.flatMap((s) => packStats(s.ids, s.store.states, current).nextDue ?? []);
    const stats = { nextDue: nextDues.length ? Math.min(...nextDues) : null };
    return (
      <>
        {top}
        <Card className={styles.done}>
          <p className={styles.bigText}>
            <Check size={28} aria-hidden="true" /> {t('cards.allDone')}
          </p>
          <p className={styles.muted}>
            {stats.nextDue ? t('cards.nextDue', { when: formatRelative(new Date(stats.nextDue), i18n.language, current) }) : t('cards.nothingDue')}
          </p>
          <div className={styles.actions}>
            <Button variant="primary" onClick={onDone}>
              {doneLabel ?? t('cards.backToPack')}
            </Button>
          </div>
        </Card>
      </>
    );
  }

  return (
    <>
      {top}
      <FlipCard
        key={`${queued!.pack}:${id}`}
        ariaLabel={t('cards.card')}
        label={sources.length > 1 ? `${source!.item.title} · ${card.subtopic}` : card.subtopic}
        flipped={flipped}
        front={
          <div className={styles.question}>
            <Markdown source={card.front} images={packImages(source!.item)} />
          </div>
        }
        back={
          <>
            <div className={styles.askedQuestion}>
              <Markdown source={card.front} images={packImages(source!.item)} />
            </div>
            <Markdown source={card.back} images={packImages(source!.item)} />
          </>
        }
      />
      {flipped && id && <ReportButton contentKey={source!.item.key} itemId={id} excerpt={card.front} />}
      {!flipped ? (
        <div className={styles.actions}>
          <Button
            variant="primary"
            icon={<Eye size={18} />}
            onClick={() => {
              setCurrentId(queued);
              setFlipped(true);
            }}
          >
            {t('cards.showAnswer')}
          </Button>
        </div>
      ) : (
        <div className={styles.ratings} role="group" aria-label={t('cards.howWell')}>
          {RATINGS.map((r) => (
            <button key={r} type="button" className={styles.rating} data-rating={r} onClick={() => rateCard(r)}>
              <strong>{t(`cards.rating.${r}`)}</strong>
              <span>{intervals && formatInterval(intervals[r] - current, t)}</span>
            </button>
          ))}
        </div>
      )}
      <p className={styles.keys}>{t('cards.keysHint')}</p>
    </>
  );
}

function shuffle(ids: string[]): string[] {
  const copy = [...ids];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

function Browse({ item, ids, store, onDone }: { item: CardsItem; ids: string[]; store: ReviewStore; onDone: () => void }) {
  const { t } = useTranslation();
  const cards = useMemo(() => cardsById(item), [item]);
  const [order, setOrder] = useState<string[] | undefined>();
  const [hideKnown, setHideKnown] = useState(false);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  // Cards marked known stay until the student moves on, so the list doesn't jump under them.
  const [keep, setKeep] = useState<string>();
  const list = (order ?? ids).filter((id) => ids.includes(id) && (!hideKnown || !store.states[id]?.k || id === keep));
  const at = Math.min(index, Math.max(0, list.length - 1));
  const id = list[at];
  const card = id ? cards.get(id) : undefined;
  const known = id ? store.states[id]?.k === true : false;

  const go = (next: number) => {
    setIndex(Math.max(0, Math.min(list.length - 1, next)));
    setFlipped(false);
    setKeep(undefined);
  };
  const toggleKnown = () => {
    if (!id) return;
    const { k: _known, ...rest } = store.states[id] ?? {};
    store.update(id, known ? rest : { ...rest, k: true });
    setKeep(id);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select, button') || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === 'ArrowRight') go(at + 1);
      else if (e.key === 'ArrowLeft') go(at - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <>
      <div className={styles.sessionBar}>
        <button type="button" className={styles.leave} onClick={onDone}>
          <ArrowLeft size={16} aria-hidden="true" /> {t('cards.stop')}
        </button>
        <h1 className={styles.sessionTitle}>{item.title}</h1>
        <p className={styles.muted}>{list.length ? t('cards.position', { n: at + 1, total: list.length }) : ''}</p>
      </div>
      <div className={styles.browseOptions}>
        <Checkbox
          label={
            <>
              <Shuffle size={16} aria-hidden="true" /> {t('cards.shuffle')}
            </>
          }
          checked={order !== undefined}
          onChange={(e) => {
            setOrder(e.target.checked ? shuffle(ids) : undefined);
            go(0);
          }}
        />
        <Checkbox label={t('cards.hideKnown')} checked={hideKnown} onChange={(e) => { setHideKnown(e.target.checked); go(0); }} />
      </div>
      {!card ? (
        <Card className={styles.done}>
          <p>{t('cards.allKnown')}</p>
        </Card>
      ) : (
        <>
          <FlipCard
            key={id}
            ariaLabel={flipped ? t('cards.backSide') : t('cards.frontSide')}
            label={card.subtopic}
            flipped={flipped}
            front={
              <div className={styles.question}>
                <Markdown source={card.front} images={packImages(item)} />
              </div>
            }
            back={<Markdown source={card.back} images={packImages(item)} />}
          />
          <div className={styles.actions}>
            <Button icon={<FlipHorizontal size={18} />} aria-pressed={flipped} onClick={() => setFlipped((f) => !f)}>
              {flipped ? t('cards.showFront') : t('cards.showBack')}
            </Button>
            {flipped && id && <ReportButton contentKey={item.key} itemId={id} excerpt={card.front} />}
          </div>
          <div className={styles.browseNav}>
            <Button icon={<ArrowLeft size={18} />} disabled={at === 0} onClick={() => go(at - 1)}>
              {t('quiz.back')}
            </Button>
            <Button variant={known ? 'secondary' : 'ghost'} icon={<Check size={18} />} aria-pressed={known} onClick={toggleKnown}>
              {known ? t('cards.known') : t('cards.markKnown')}
            </Button>
            <Button variant="primary" icon={<ArrowRight size={18} />} disabled={at >= list.length - 1} onClick={() => go(at + 1)}>
              {t('quiz.next')}
            </Button>
          </div>
        </>
      )}
      <p className={styles.keys}>{t('cards.browseKeysHint')}</p>
    </>
  );
}
