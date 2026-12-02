import type { TodayContext, TodayItem, TodayPart } from '../../app/today';
import type { CatalogEntry } from '../../content/schema';
import { useCachedDetailsOf } from '../../data/progress';
import { cardStateSchema, dueBy, type CardStates } from './srs';

const endOfDay = (now: number) => new Date(now).setHours(24, 0, 0, 0);

/** Packs the student has started that may have cards due by `until` (the summary keeps each pack's next due time). */
export function packsToCheck(ctx: TodayContext, until: number): CatalogEntry[] {
  return ctx.entries.filter((e) => {
    const progress = e.type === 'cards' ? ctx.summary.items[e.key] : undefined;
    // Without nextDueAt (written before step 13), the pack's details tell.
    return progress && progress.nextDueAt !== null && (progress.nextDueAt === undefined || progress.nextDueAt <= until);
  });
}

/** Cards due today per pack, most first, and "Study all due" across packs. */
export function cardsDueItems(ctx: TodayContext, packs: readonly { entry: CatalogEntry; states: CardStates }[], until: number): TodayItem[] {
  const due = packs
    .map(({ entry, states }) => ({ entry, count: dueBy(Object.keys(states), states, until) }))
    .filter((p) => p.count > 0)
    .sort((a, b) => b.count - a.count || a.entry.title.localeCompare(b.entry.title));
  if (!due.length) return [];
  const total = due.reduce((n, p) => n + p.count, 0);
  return [
    { id: 'cards:all', group: 'cards', type: 'cards', title: ctx.t('today.studyAllDue', { count: total }), href: '/flashcards/due', rank: 0, primary: true },
    ...due.map(({ entry, count }, i): TodayItem => ({ id: `cards:${entry.key}`, key: entry.key, group: 'cards', type: 'cards', title: entry.title, href: `${ctx.hrefOf(entry)}?mode=study`, note: ctx.t('today.cardsDue', { count }), rank: i + 1 })),
  ];
}

function useCardsDue(ctx: TodayContext): readonly TodayItem[] | undefined {
  const until = endOfDay(ctx.now);
  const packs = packsToCheck(ctx, until);
  // The hook compares the keys by value, so a new array each render is fine.
  const details = useCachedDetailsOf(
    packs.map((e) => e.key),
    cardStateSchema,
  );
  if (!details) return undefined;
  return cardsDueItems(
    ctx,
    packs.map((entry) => ({ entry, states: details[entry.key] ?? {} })),
    until,
  );
}

export const flashcardsToday: TodayPart = { useItems: useCardsDue };
