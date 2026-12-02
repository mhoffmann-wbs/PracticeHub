import type { TodayContext, TodayItem } from '../app/today';
import type { CatalogEntry } from '../content/schema';
import type { SummaryEntry } from '../data/progressSchemas';

// Helpers for the sections' Today parts (src/app/today.ts). No Firebase here.

/** The entry is for one of the student's courses (all are, without batches or course tags). */
export const inCourses = (entry: CatalogEntry, courses: readonly string[]) => !courses.length || !entry.courses.length || entry.courses.some((c) => courses.includes(c));

/**
 * "Continue": items of a type the student started and hasn't finished, most recent first.
 * `include` can add items (e.g. a quiz attempt saved in this browser) or drop some.
 */
export function continueItems(
  ctx: TodayContext,
  type: string,
  options: { limit?: number; include?: (entry: CatalogEntry, progress: SummaryEntry | undefined) => boolean; note?: (entry: CatalogEntry, progress: SummaryEntry | undefined) => string } = {},
): TodayItem[] {
  const { limit = 5, include = (_e, p) => !!p && !p.completed && p.percent > 0, note = (_e, p) => ctx.t('today.percentDone', { percent: p?.percent ?? 0 }) } = options;
  return ctx.entries
    .filter((e) => e.type === type && include(e, ctx.summary.items[e.key]))
    .map((e) => ({ entry: e, at: ctx.summary.items[e.key]?.lastActiveAt?.toMillis() ?? ctx.now }))
    .sort((a, b) => b.at - a.at)
    .slice(0, limit)
    .map(({ entry, at }) => ({ id: `continue:${entry.key}`, key: entry.key, group: 'continue', type, title: entry.title, href: ctx.hrefOf(entry), note: note(entry, ctx.summary.items[entry.key]), rank: -at }));
}
