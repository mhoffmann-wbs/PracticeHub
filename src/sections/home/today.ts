import type { TodayContext, TodayItem, TodayPart } from '../../app/today';
import { describeAssignment } from '../../catalog/assignmentText';
import { inCourses } from '../../catalog/today';
import { versionsOf } from '../../catalog/translations';
import type { CatalogEntry } from '../../content/schema';
import { dueOf, primaryAssignment, timedStatus } from '../../data/assignmentModel';

// The Today page's own groups: what is due, what is new, and practice for weak topics.

const DAY = 86_400_000;
/** Overdue assignments stay this long. */
const OVERDUE_MS = 14 * DAY;
/** Items count as new this long after the student first saw them listed. */
export const NEW_FOR_MS = 7 * DAY;
/** A topic is weak below this share of correct answers, once it has enough answers. */
export const WEAK_PERCENT = 70;
export const WEAK_MIN_QUESTIONS = 5;

/** Timed quizzes that are open or upcoming and shares with a due date, open ones first, then by date. */
export function dueItems(ctx: TodayContext): TodayItem[] {
  const { now, summary } = ctx;
  return [...new Set(ctx.assignments.map((a) => a.contentKey))].flatMap((key): TodayItem[] => {
    const entry = ctx.entries.find((e) => e.key === key);
    const a = primaryAssignment(ctx.assignments, key, now);
    if (!entry || !a) return [];
    const progress = summary.items[key];
    let rank: number;
    if (a.kind === 'timed') {
      const status = timedStatus(a, now);
      // Done in this window (a self-paced run before it opened doesn't count).
      const submitted = progress?.completed && (progress.lastActiveAt?.toMillis() ?? 0) >= a.opensAt;
      if (status === 'closed' || submitted) return [];
      rank = status === 'open' ? a.closesAt - 1e15 : a.opensAt;
    } else {
      const due = dueOf(a);
      if (due === null || progress?.completed || due < now - OVERDUE_MS) return [];
      rank = due;
    }
    // Opened in the UI language when the shared item has a version in it.
    const shown = versionsOf(ctx.entries, entry).find((v) => v.lang === ctx.language) ?? entry;
    return [{ id: `due:${key}`, key, group: 'due', type: entry.type, title: shown.title, href: ctx.hrefOf(shown), note: describeAssignment(a, ctx.t, ctx.language, now), rank }];
  });
}

/**
 * Items added to the catalog or shared with the student's batches since they first saw them
 * listed, within NEW_FOR_MS, that they haven't started (merely opening one doesn't count).
 */
export function newItems(ctx: TodayContext): TodayItem[] {
  const recent = (seen: number | undefined) => seen !== undefined && seen > ctx.now - NEW_FOR_MS;
  const items = new Map<string, TodayItem>();
  const add = (entry: CatalogEntry, seen: number, shared: boolean) => {
    const progress = ctx.summary.items[entry.key];
    if (progress?.completed || progress?.percent || (!shared && !inCourses(entry, ctx.courses))) return;
    if (items.get(entry.key)?.note && !shared) return;
    items.set(entry.key, { id: `new:${entry.key}`, key: entry.key, group: 'new', type: entry.type, title: entry.title, href: ctx.hrefOf(entry), note: ctx.t(shared ? 'today.sharedWithYou' : 'today.added'), rank: -seen });
  };
  for (const a of ctx.assignments) {
    const seen = ctx.firstSeen[`assignment:${a.id}`];
    const entry = ctx.entries.find((e) => e.key === a.contentKey);
    if (entry && recent(seen)) add(entry, seen!, true);
  }
  for (const entry of ctx.entries) {
    const seen = ctx.firstSeen[`entry:${entry.key}`];
    if (recent(seen) && !items.has(entry.key)) add(entry, seen!, false);
  }
  return [...items.values()];
}

/** Topics the student answers worst (at least WEAK_MIN_QUESTIONS answers, under WEAK_PERCENT correct), weakest first. */
export function weakTopics(ctx: TodayContext): { topic: string; percent: number }[] {
  return Object.entries(ctx.summary.game.topics)
    .filter(([, { n }]) => n >= WEAK_MIN_QUESTIONS)
    .map(([topic, { c, n }]) => ({ topic, percent: Math.round((c / n) * 100) }))
    .filter((t) => t.percent < WEAK_PERCENT)
    .sort((a, b) => a.percent - b.percent || a.topic.localeCompare(b.topic));
}

/** For the two weakest topics, up to two unfinished items each (quizzes and flashcards first). */
export function suggestedItems(ctx: TodayContext): TodayItem[] {
  const typeOrder = ['quiz', 'cards', 'warmup', 'material'];
  const topicName = (id: string) => ctx.catalog.topics.find((t) => t.id === id)?.name[ctx.language === 'de' ? 'de' : 'en'] ?? id;
  const used = new Set<string>();
  return weakTopics(ctx)
    .slice(0, 2)
    .flatMap(({ topic, percent }, i) =>
      ctx.entries
        .filter((e) => e.topics.includes(topic) && typeOrder.includes(e.type) && !ctx.summary.items[e.key]?.completed && inCourses(e, ctx.courses) && !used.has(e.key))
        .sort((a, b) => typeOrder.indexOf(a.type) - typeOrder.indexOf(b.type) || (a.order ?? Infinity) - (b.order ?? Infinity) || a.title.localeCompare(b.title))
        .slice(0, 2)
        .map((entry, j): TodayItem => {
          used.add(entry.key);
          return { id: `suggested:${entry.key}`, key: entry.key, group: 'suggested', type: entry.type, title: entry.title, href: ctx.hrefOf(entry), note: ctx.t('today.weakTopic', { topic: topicName(topic), percent }), rank: i * 10 + j };
        }),
    );
}

export const homeToday: TodayPart = {
  useItems: (ctx) => [...dueItems(ctx), ...newItems(ctx), ...suggestedItems(ctx)],
};
