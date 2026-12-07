import i18n from 'i18next';
import type { TodayContext } from '../app/today';
import type { Catalog, CatalogEntry } from '../content/schema';
import type { Assignment, ShareAssignment, TimedAssignment } from '../data/assignmentModel';
import { EMPTY_GAME } from '../data/gameModel';
import { EMPTY_SUMMARY, type SummaryEntry } from '../data/progressSchemas';

// A seeded student for the Today contributors' tests: a small catalog, progress and assignments
// around NOW (Wednesday 2 Dec 2026, noon).

export const DAY = 86_400_000;
export const NOW = new Date(2026, 11, 2, 12).getTime();

/** A stand-in for Firestore's Timestamp (only src/data/ imports Firebase). */
export const at = (ms: number) => ({ toMillis: () => ms, toDate: () => new Date(ms) }) as unknown as NonNullable<SummaryEntry['lastActiveAt']>;

export const entry = (key: string, over: Partial<CatalogEntry> = {}): CatalogEntry => {
  const [type, id] = key.split(':') as [string, string];
  return { key, type, id, title: `Title ${id}`, courses: ['data-science'], topics: [], lang: 'en', visibility: 'public', excerpt: '', ...over };
};

export const progress = (percent: number, lastActive: number, over: Partial<SummaryEntry> = {}): SummaryEntry => ({
  type: 'x',
  percent,
  completed: percent === 100,
  timeSpentSec: 60,
  lastActiveAt: at(lastActive),
  ...over,
});

export const share = (id: string, contentKey: string, dueAt: number | null): ShareAssignment => ({ id, kind: 'share', batchId: 'b1', contentKey, dueAt, createdBy: 'teacher' });

export const timed = (id: string, contentKey: string, opensAt: number, closesAt: number): TimedAssignment => ({
  id,
  kind: 'timed',
  batchId: 'b1',
  contentKey,
  dueAt: null,
  createdBy: 'teacher',
  opensAt,
  closesAt,
  durationMin: 20,
  releaseResults: 'immediately',
  released: false,
  singleAttempt: true,
});

export function todayContext(over: Partial<Omit<TodayContext, 'summary'>> & { items?: Record<string, SummaryEntry>; game?: Partial<typeof EMPTY_GAME>; assignments?: Assignment[] } = {}): TodayContext {
  const { items = {}, game = {}, ...rest } = over;
  const entries = rest.entries ?? [];
  const catalog: Catalog = {
    version: 'v',
    defaultLanguage: 'en',
    courses: [],
    topics: [
      { id: 'sql', name: { en: 'SQL', de: 'SQL' }, courses: ['data-science'] },
      { id: 'python', name: { en: 'Python', de: 'Python' }, courses: ['data-science'] },
    ],
    datasets: [],
    sets: [],
    badges: [],
    deleted: [],
    entries: [...entries],
  };
  return {
    catalog,
    entries,
    hrefOf: (e) => `/${e.type}/${e.id}`,
    summary: { ...EMPTY_SUMMARY, items, game: { ...EMPTY_GAME, ...game } },
    assignments: [],
    courses: [],
    firstSeen: {},
    now: NOW,
    t: i18n.getFixedT('en'),
    language: 'en',
    ...rest,
  };
}
