import { ArrowRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { z } from 'zod';
import { useContentTypes, useTodayParts } from '../../app/SectionsContext';
import { LATER_GROUPS, TODAY_GROUPS, type TodayContext, type TodayGroup, type TodayItem, type TodayPart } from '../../app/today';
import { useContentAccess, visibleEntries } from '../../catalog/access';
import { useCatalog } from '../../catalog/useCatalog';
import type { Catalog, CatalogEntry } from '../../content/schema';
import { useProgressSummary } from '../../data/progress';
import { useSession } from '../../data/session';
import { readStored, writeStored } from '../../lib/storage';
import { Skeleton } from '../../ui/Skeleton';
import { GameStats, useEarnedBadges, useGamificationShown } from './game';
import styles from './TodayView.module.css';

/**
 * The Today page's body: streak and XP, the groups of items the sections contribute with what is
 * waiting above `explore` (the section tiles) and what is new below.
 */
export function Today({ explore }: { explore: React.ReactNode }) {
  const { t, i18n } = useTranslation();
  const catalog = useCatalog();
  const access = useContentAccess();
  const { loaded, summary } = useProgressSummary();
  const parts = useParts();
  const contentTypes = useContentTypes();
  const session = useSession();
  const [now] = useState(() => Date.now());

  const entries = useMemo(
    () => (catalog.status === 'ready' && !access.loading ? visibleEntries(catalog.catalog, access).filter((e) => contentTypes[e.type]) : undefined),
    [catalog, access, contentTypes],
  );
  const uid = session.status === 'signedIn' ? session.user.uid : 'local';
  const firstSeen = useFirstSeen(uid, entries, access.assignments, now);

  if (catalog.status !== 'ready' || !entries || !firstSeen || !loaded || !parts) {
    return (
      <>
        <Skeleton lines={6} height={20} />
        {explore}
      </>
    );
  }
  const courses = session.status === 'signedIn' ? [...new Set(session.batches.map((b) => b.course))] : [];
  const ctx: TodayContext = {
    catalog: catalog.catalog,
    entries,
    hrefOf: (e) => contentTypes[e.type]?.href(e.id) ?? '/',
    summary,
    assignments: access.assignments,
    courses,
    firstSeen,
    now,
    t,
    language: i18n.language,
  };
  return (
    <>
      {session.status === 'signedIn' && session.role === 'student' && <Game catalog={catalog.catalog} ctx={ctx} loaded={loaded} />}
      <Groups parts={parts} ctx={ctx} explore={explore} />
    </>
  );
}

/** The sections' Today parts, loaded once. */
function useParts(): readonly TodayPart[] | undefined {
  const loaders = useTodayParts();
  const [parts, setParts] = useState<readonly TodayPart[]>();
  useEffect(() => {
    let cancelled = false;
    void Promise.all(loaders.map((load) => load())).then((loaded) => !cancelled && setParts(loaded));
    return () => {
      cancelled = true;
    };
  }, [loaders]);
  return parts;
}

const firstSeenSchema = z.record(z.string(), z.number());

/**
 * When the student first saw each entry and assignment listed here (for "New for you"). On the
 * first visit the catalog counts as seen long ago; what their batches share is new all the same.
 */
function useFirstSeen(uid: string, entries: readonly CatalogEntry[] | undefined, assignments: readonly { id: string }[], now: number) {
  const [seen, setSeen] = useState<{ id: string; values: Record<string, number> }>();
  const keys = entries ? [...entries.map((e) => `entry:${e.key}`), ...assignments.map((a) => `assignment:${a.id}`)] : undefined;
  const id = keys && `${uid}\n${keys.join('\n')}`;
  if (id !== undefined && seen?.id !== id) {
    const stored = readStored(`today.firstSeen.${uid}`, firstSeenSchema);
    setSeen({ id, values: Object.fromEntries(keys!.map((k) => [k, stored?.[k] ?? (stored || k.startsWith('assignment:') ? now : 0)])) });
  }
  useEffect(() => {
    if (seen) writeStored(`today.firstSeen.${uid}`, seen.values);
  }, [uid, seen]);
  return seen?.values;
}

function Game({ catalog, ctx, loaded }: { catalog: Catalog; ctx: TodayContext; loaded: boolean }) {
  const [shown] = useGamificationShown();
  const earned = useEarnedBadges(catalog, ctx.summary, loaded, ctx.entries);
  if (!shown) return null;
  return <GameStats summary={ctx.summary} badges={catalog.badges} earned={earned} now={ctx.now} />;
}

function Groups({ parts, ctx, explore }: { parts: readonly TodayPart[]; ctx: TodayContext; explore: React.ReactNode }) {
  const { t } = useTranslation();
  // The parts are fixed once loaded, so the hooks run in the same order on every render.
  const lists = parts.map((part) => part.useItems(ctx));
  if (lists.some((l) => l === undefined)) {
    return (
      <>
        <Skeleton lines={4} height={20} />
        {explore}
      </>
    );
  }

  const shown = new Set<string>();
  const groups = TODAY_GROUPS.map((group) => {
    const items = lists
      .flatMap((l) => l ?? [])
      .filter((item) => item.group === group)
      .sort((a, b) => a.rank - b.rank)
      .filter((item) => !item.key || !shown.has(item.key));
    items.forEach((item) => item.key && shown.add(item.key));
    return { group, items };
  }).filter((g) => g.items.length);

  const now = groups.filter((g) => !LATER_GROUPS.has(g.group));
  const later = groups.filter((g) => LATER_GROUPS.has(g.group));
  return (
    <>
      {now.length ? (
        now.map((g) => <Group key={g.group} {...g} />)
      ) : (
        <section className={styles.group} aria-labelledby="today-empty">
          <h2 id="today-empty">{t('today.allClear')}</h2>
          <p className={styles.muted}>{t('today.allClearHint')}</p>
        </section>
      )}
      {explore}
      {later.map((g) => (
        <Group key={g.group} {...g} />
      ))}
    </>
  );
}

function Group({ group, items }: { group: TodayGroup; items: TodayItem[] }) {
  const { t } = useTranslation();
  const contentTypes = useContentTypes();
  return (
    <section className={styles.group} aria-labelledby={`today-${group}`}>
      <h2 id={`today-${group}`}>{t(`today.groups.${group}`)}</h2>
      {items
        .filter((i) => i.primary)
        .map((item) => (
          <Link key={item.id} to={item.href} className={styles.primary}>
            {item.title} <ArrowRight size={18} aria-hidden="true" />
          </Link>
        ))}
      <ul>
        {items
          .filter((i) => !i.primary)
          .map((item) => (
            <Row key={item.id} item={item} icon={item.icon ?? contentTypes[item.type]?.icon} />
          ))}
      </ul>
    </section>
  );
}

function Row({ item, icon: Icon }: { item: TodayItem; icon?: React.ComponentType<{ size?: number; 'aria-hidden'?: boolean; className?: string }> }) {
  return (
    <li>
      {Icon && <Icon size={20} aria-hidden={true} className={styles.icon} />}
      <span className={styles.text}>
        <Link to={item.href}>{item.title}</Link>
        {item.note && <span className={styles.muted}>{item.note}</span>}
      </span>
    </li>
  );
}
