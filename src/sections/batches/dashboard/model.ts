import type { CatalogEntry } from '../../../content/schema';
import { localDay, streakOf } from '../../../data/gameModel';
import type { Summary, SummaryEntry } from '../../../data/progressSchemas';

// The instructor dashboard's numbers (docs/plan/12-instructor-dashboard.md), computed from the
// students' summaries (and, for weak topics, optionally from quiz attempts). No Firebase here.

export interface StudentRow {
  uid: string;
  name: string;
  summary: Summary;
  /** A guest (step 17): their practice stays in their browser, so the summary is empty. */
  guest?: boolean;
}

export interface Filters {
  /** Content types to show; all when empty. */
  types: readonly string[];
  course?: string;
  topic?: string;
  assignedOnly: boolean;
  /** Only progress made in this period counts (by the item's last activity), inclusive days. */
  from?: Date;
  to?: Date;
}

export const NO_FILTERS: Filters = { types: [], assignedOnly: false };

export interface Column {
  entry: CatalogEntry;
  assigned: boolean;
}

export function filterColumns(columns: readonly Column[], f: Filters): Column[] {
  return columns.filter(
    ({ entry, assigned }) =>
      (!f.types.length || f.types.includes(entry.type)) &&
      (!f.course || entry.courses.includes(f.course)) &&
      (!f.topic || entry.topics.includes(f.topic)) &&
      (!f.assignedOnly || assigned),
  );
}

const endOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();

/** A student's progress on an item, if it falls in the filters' period. */
export function cellOf(row: StudentRow, key: string, f: Filters = NO_FILTERS): SummaryEntry | undefined {
  const entry = row.summary.items[key];
  if (!entry || (!f.from && !f.to)) return entry;
  const at = entry.lastActiveAt?.toMillis();
  if (at === undefined) return undefined;
  if (f.from && at < f.from.getTime()) return undefined;
  if (f.to && at >= endOfDay(f.to)) return undefined;
  return entry;
}

/** The score as a percentage, where the item has one. */
export const scorePercent = (entry: SummaryEntry | undefined): number | undefined =>
  entry?.score !== undefined && entry.maxScore ? Math.round((entry.score / entry.maxScore) * 1000) / 10 : undefined;

const mean = (values: readonly number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : undefined);
const round1 = (v: number | undefined) => (v === undefined ? undefined : Math.round(v * 10) / 10);

/** When the student last practised anything (their summary's newest item). */
export function lastActivity(row: StudentRow): Date | undefined {
  let newest: number | undefined;
  for (const entry of Object.values(row.summary.items)) {
    const at = entry.lastActiveAt?.toMillis();
    if (at !== undefined && (newest === undefined || at > newest)) newest = at;
  }
  return newest === undefined ? undefined : new Date(newest);
}

export interface StudentTotals {
  /** Average percentage over the columns (not started = 0). */
  completion: number;
  done: number;
  /** Average score percentage over the scored items. */
  score?: number;
  timeSec: number;
  lastActive?: Date;
  /** Current streak in days. */
  streak: number;
}

export function studentTotals(row: StudentRow, columns: readonly Column[], f: Filters = NO_FILTERS, today = localDay(Date.now())): StudentTotals {
  const cells = columns.map((c) => cellOf(row, c.entry.key, f));
  return {
    completion: round1(mean(cells.map((c) => c?.percent ?? 0))) ?? 0,
    done: cells.filter((c) => c?.completed).length,
    score: round1(mean(cells.flatMap((c) => scorePercent(c) ?? []))),
    timeSec: cells.reduce((sum, c) => sum + (c?.timeSpentSec ?? 0), 0),
    lastActive: lastActivity(row),
    streak: streakOf(row.summary.game.days, today).current,
  };
}

export interface ItemTotals {
  opened: number;
  completed: number;
  score?: number;
}

export function itemTotals(column: Column, rows: readonly StudentRow[], f: Filters = NO_FILTERS): ItemTotals {
  const cells = rows.flatMap((r) => cellOf(r, column.entry.key, f) ?? []);
  return { opened: cells.length, completed: cells.filter((c) => c.completed).length, score: round1(mean(cells.flatMap((c) => scorePercent(c) ?? []))) };
}

export type SortBy = 'name' | 'activity' | 'completion' | 'score';

/** Rows sorted: names A–Z, the rest highest first (missing values last). */
export function sortRows(rows: readonly StudentRow[], by: SortBy, columns: readonly Column[], f: Filters = NO_FILTERS): StudentRow[] {
  const byName = (a: StudentRow, b: StudentRow) => a.name.localeCompare(b.name);
  if (by === 'name') return [...rows].sort(byName);
  const value = (r: StudentRow) => {
    if (by === 'activity') return lastActivity(r)?.getTime();
    const totals = studentTotals(r, columns, f);
    return by === 'completion' ? totals.completion : totals.score;
  };
  const values = new Map(rows.map((r) => [r.uid, value(r)]));
  return [...rows].sort((a, b) => (values.get(b.uid) ?? -Infinity) - (values.get(a.uid) ?? -Infinity) || byName(a, b));
}

/** Students without practice in the last `days` days (or never), longest inactive first. Guests' practice isn't shared, so they never count. */
export function inactiveStudents(rows: readonly StudentRow[], days: number, now: number): { row: StudentRow; lastActive?: Date }[] {
  const limit = now - days * 86_400_000;
  return rows
    .filter((row) => !row.guest)
    .map((row) => ({ row, lastActive: lastActivity(row) }))
    .filter(({ lastActive }) => !lastActive || lastActive.getTime() < limit)
    .sort((a, b) => (a.lastActive?.getTime() ?? -Infinity) - (b.lastActive?.getTime() ?? -Infinity) || a.row.name.localeCompare(b.row.name));
}

// ---- Weak topics ----

/** A quiz attempt's per-question results, with each question's own topics (if it has any). */
export interface QuestionResults {
  questions: { topics?: readonly string[]; points: number; maxPoints: number }[];
}

export interface TopicScore {
  topic: string;
  /** Items tagged with the topic (among the columns). */
  items: number;
  /** Average completion (0–100) over students × tagged items; not started counts as 0. */
  completion: number;
  /** Average correctness (0–100) over the samples; none when nothing was scored. */
  correctness?: number;
  /** How many results the correctness is based on. */
  samples: number;
}

/**
 * Completion and correctness per topic. Completion counts every student × item tagged with the
 * topic. Correctness comes from item scores, or, where a quiz attempt's question results are
 * given (`questionResults[uid][contentKey]`), from its questions: each answerable question counts
 * once, for its own topics if it has any, else the quiz's. Weakest (lowest correctness) first.
 */
export function weakTopics(rows: readonly StudentRow[], columns: readonly Column[], questionResults: Readonly<Record<string, Readonly<Record<string, QuestionResults>>>> = {}, f: Filters = NO_FILTERS): TopicScore[] {
  const completion = new Map<string, number[]>();
  const correctness = new Map<string, number[]>();
  const items = new Map<string, number>();
  const push = (map: Map<string, number[]>, topic: string, v: number) => map.set(topic, [...(map.get(topic) ?? []), v]);

  for (const { entry } of columns) for (const topic of entry.topics) items.set(topic, (items.get(topic) ?? 0) + 1);
  for (const row of rows) {
    for (const { entry } of columns) {
      const cell = cellOf(row, entry.key, f);
      for (const topic of entry.topics) push(completion, topic, cell?.percent ?? 0);
      const detailed = questionResults[row.uid]?.[entry.key];
      if (detailed) {
        for (const q of detailed.questions) {
          if (!q.maxPoints) continue;
          for (const topic of q.topics?.length ? q.topics : entry.topics) push(correctness, topic, (q.points / q.maxPoints) * 100);
        }
      } else {
        const score = scorePercent(cell);
        if (score !== undefined) for (const topic of entry.topics) push(correctness, topic, score);
      }
    }
  }
  const topics = new Set([...completion.keys(), ...correctness.keys()]);
  return [...topics]
    .map((topic) => ({
      topic,
      items: items.get(topic) ?? 0,
      completion: round1(mean(completion.get(topic) ?? [])) ?? 0,
      correctness: round1(mean(correctness.get(topic) ?? [])),
      samples: correctness.get(topic)?.length ?? 0,
    }))
    .sort((a, b) => (a.correctness ?? Infinity) - (b.correctness ?? Infinity) || a.completion - b.completion || a.topic.localeCompare(b.topic));
}
