import { describe, expect, it } from 'vitest';
import type { CatalogEntry } from '../../../content/schema';
import { EMPTY_GAME } from '../../../data/gameModel';
import type { SummaryEntry } from '../../../data/progressSchemas';
import { filterColumns, inactiveStudents, itemTotals, sortRows, studentTotals, weakTopics, type Column, type StudentRow } from './model';

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 2, 12);
// A stand-in for Firestore's Timestamp (only src/data/ imports Firebase).
const at = (daysAgo: number) => {
  const ms = NOW - daysAgo * DAY;
  return { toMillis: () => ms, toDate: () => new Date(ms) } as unknown as NonNullable<SummaryEntry['lastActiveAt']>;
};

const entry = (type: string, id: string, topics: string[], courses = ['data-science']): CatalogEntry =>
  ({ key: `${type}:${id}`, type, id, title: id, courses, topics, lang: 'en', visibility: 'public', excerpt: '' }) as CatalogEntry;
const columns: Column[] = [
  { entry: entry('quiz', 'q1', ['sql', 'statistics']), assigned: true },
  { entry: entry('material', 'm1', ['sql'], ['data-analytics']), assigned: false },
  { entry: entry('cards', 'c1', ['python']), assigned: false },
];
const cell = (percent: number, daysAgo: number, extra: Partial<SummaryEntry> = {}): SummaryEntry => ({ type: 'x', percent, completed: percent === 100, timeSpentSec: 60, lastActiveAt: at(daysAgo), ...extra });
const row = (uid: string, name: string, items: Record<string, SummaryEntry>): StudentRow => ({ uid, name, summary: { items, totalTimeSec: 0, batches: ['b'], game: EMPTY_GAME } });

const ada = row('a', 'Ada', { 'quiz:q1': cell(100, 1, { score: 8, maxScore: 10 }), 'material:m1': cell(50, 3) });
const bob = row('b', 'Bob', { 'quiz:q1': cell(100, 10, { score: 4, maxScore: 10 }), 'material:m1': cell(100, 10), 'cards:c1': cell(20, 9) });
const cem = row('c', 'Cem', {});

describe('dashboard numbers', () => {
  it('weak topics, by hand: completion over students × items, correctness from scores or question results', () => {
    // Bob's quiz attempt in detail: a statistics question (right), one with the quiz's topics
    // (wrong), a python question (right) and an info slide (no points).
    const questions = { b: { 'quiz:q1': { questions: [{ topics: ['statistics'], points: 1, maxPoints: 1 }, { points: 0, maxPoints: 1 }, { topics: ['python'], points: 2, maxPoints: 2 }, { points: 0, maxPoints: 0 }] } } };
    expect(weakTopics([ada, bob], columns, questions)).toEqual([
      // Completion: Ada q1 100, m1 50; Bob q1 100, m1 100 → 87.5. Correctness: Ada's score 80, Bob's question 2: 0 → 40.
      { topic: 'sql', items: 2, completion: 87.5, correctness: 40, samples: 2 },
      // Ada 80; Bob's question 1: 100 and question 2: 0 → 60.
      { topic: 'statistics', items: 1, completion: 100, correctness: 60, samples: 3 },
      // Completion: Ada 0, Bob 20 → 10. Correctness only from Bob's python question: 100.
      { topic: 'python', items: 1, completion: 10, correctness: 100, samples: 1 },
    ]);
    // Without the question results, Bob's quiz counts with its score (40) for both topics; on a tie, lower completion first.
    expect(weakTopics([ada, bob], columns).map((t) => [t.topic, t.correctness])).toEqual([['sql', 60], ['statistics', 60], ['python', undefined]]);
  });

  it('totals per student and per item, with the period filter', () => {
    expect(studentTotals(ada, columns)).toEqual({ completion: 50, done: 1, score: 80, timeSec: 120, lastActive: at(1).toDate(), streak: 0 });
    expect(studentTotals(cem, columns)).toEqual({ completion: 0, done: 0, score: undefined, timeSec: 0, lastActive: undefined, streak: 0 });
    expect(itemTotals(columns[0]!, [ada, bob, cem])).toEqual({ opened: 2, completed: 2, score: 60 });
    // Only the last week: Bob's work is older.
    const week = { types: [], assignedOnly: false, from: new Date(NOW - 7 * DAY) };
    expect(itemTotals(columns[0]!, [ada, bob, cem], week)).toEqual({ opened: 1, completed: 1, score: 80 });
    expect(studentTotals(bob, columns, week)).toMatchObject({ completion: 0, done: 0, timeSec: 0 });
  });

  it('filters columns and sorts rows', () => {
    expect(filterColumns(columns, { types: ['quiz', 'material'], assignedOnly: false, topic: 'sql', course: 'data-science' }).map((c) => c.entry.id)).toEqual(['q1']);
    expect(filterColumns(columns, { types: [], assignedOnly: true }).map((c) => c.entry.id)).toEqual(['q1']);
    expect(sortRows([cem, bob, ada], 'name', columns).map((r) => r.name)).toEqual(['Ada', 'Bob', 'Cem']);
    expect(sortRows([cem, bob, ada], 'activity', columns).map((r) => r.name)).toEqual(['Ada', 'Bob', 'Cem']);
    expect(sortRows([cem, ada, bob], 'completion', columns).map((r) => r.name)).toEqual(['Bob', 'Ada', 'Cem']);
    expect(sortRows([cem, bob, ada], 'score', columns).map((r) => r.name)).toEqual(['Ada', 'Bob', 'Cem']);
  });

  it('lists students inactive for N days, never-active first', () => {
    expect(inactiveStudents([ada, bob, cem], 7, NOW).map((x) => x.row.name)).toEqual(['Cem', 'Bob']);
    expect(inactiveStudents([ada, bob, cem], 30, NOW).map((x) => x.row.name)).toEqual(['Cem']);
  });
});
