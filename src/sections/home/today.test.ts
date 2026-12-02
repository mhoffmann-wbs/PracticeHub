import { describe, expect, it } from 'vitest';
import { DAY, entry, NOW, progress, share, timed, todayContext } from '../../test/today';
import { dueItems, newItems, suggestedItems, weakTopics } from './today';

const HOUR = 3_600_000;

describe('due', () => {
  const entries = [entry('quiz:timed-open'), entry('quiz:timed-later'), entry('quiz:timed-past'), entry('material:due-soon'), entry('material:due-later'), entry('material:no-date'), entry('material:done'), entry('material:long-overdue')];
  const assignments = [
    timed('t1', 'quiz:timed-open', NOW - HOUR, NOW + 2 * HOUR),
    timed('t2', 'quiz:timed-later', NOW + 2 * DAY, NOW + 2 * DAY + HOUR),
    timed('t3', 'quiz:timed-past', NOW - 2 * DAY, NOW - DAY),
    share('s1', 'material:due-soon', NOW + DAY),
    share('s2', 'material:due-later', NOW + 5 * DAY),
    share('s3', 'material:no-date', null),
    share('s4', 'material:done', NOW + DAY),
    share('s5', 'material:long-overdue', NOW - 20 * DAY),
  ];

  it('lists open timed quizzes first, then by date; leaves out closed, undated, done and long overdue items', () => {
    const ctx = todayContext({ entries, assignments, items: { 'material:done': progress(100, NOW - HOUR) } });
    const items = dueItems(ctx).sort((a, b) => a.rank - b.rank);
    expect(items.map((i) => i.key)).toEqual(['quiz:timed-open', 'material:due-soon', 'quiz:timed-later', 'material:due-later']);
    expect(items[0]).toMatchObject({ group: 'due', href: '/quiz/timed-open', note: expect.stringMatching(/^Timed quiz · open until/) });
    expect(items[1]!.note).toMatch(/^Due /);
  });

  it('drops a timed quiz once it was done in its window, not for a run before it opened', () => {
    const open = [timed('t1', 'quiz:timed-open', NOW - HOUR, NOW + 2 * HOUR)];
    expect(dueItems(todayContext({ entries, assignments: open, items: { 'quiz:timed-open': progress(100, NOW - 2 * HOUR) } }))).toHaveLength(1);
    expect(dueItems(todayContext({ entries, assignments: open, items: { 'quiz:timed-open': progress(100, NOW - HOUR / 2) } }))).toHaveLength(0);
  });

  it('ignores assignments for items the student cannot see', () => {
    expect(dueItems(todayContext({ entries: [], assignments }))).toEqual([]);
  });
});

describe('new for you', () => {
  const entries = [entry('quiz:fresh'), entry('quiz:old'), entry('quiz:other-course', { courses: ['cloud-computing'] }), entry('quiz:started'), entry('material:shared', { courses: ['cloud-computing'] })];
  const opened = { 'material:shared': progress(0, NOW - HOUR), 'quiz:started': progress(10, NOW) };
  const firstSeen = {
    'entry:quiz:fresh': NOW - DAY,
    'entry:quiz:old': NOW - 10 * DAY,
    'entry:quiz:other-course': NOW - DAY,
    'entry:quiz:started': NOW - DAY,
    'entry:material:shared': 0,
    'assignment:s1': NOW - HOUR,
  };

  it('lists items first seen in the last week, in the student’s courses, not yet started, newest first', () => {
    const ctx = todayContext({ entries, firstSeen, courses: ['data-science'], assignments: [share('s1', 'material:shared', null)], items: opened });
    expect(newItems(ctx).map((i) => [i.key, i.note])).toEqual([
      ['material:shared', 'Shared with your batch'],
      ['quiz:fresh', 'New in the library'],
    ]);
  });

  it('lists nothing on the first visit (everything seen long ago)', () => {
    const seenLongAgo = Object.fromEntries(Object.keys(firstSeen).map((k) => [k, 0]));
    expect(newItems(todayContext({ entries, firstSeen: seenLongAgo }))).toEqual([]);
  });
});

describe('suggested practice', () => {
  const entries = [
    entry('material:sql-intro', { topics: ['sql'] }),
    entry('quiz:sql-1', { topics: ['sql'] }),
    entry('quiz:sql-2', { topics: ['sql'], order: 1 }),
    entry('cards:sql-pack', { topics: ['sql'] }),
    entry('quiz:python-1', { topics: ['python'] }),
    entry('quiz:stats-1', { topics: ['statistics'] }),
  ];
  const game = { topics: { sql: { c: 4, n: 10 }, python: { c: 6, n: 10 }, statistics: { c: 1, n: 3 }, linux: { c: 9, n: 10 } } };

  it('finds weak topics with enough answers, weakest first', () => {
    expect(weakTopics(todayContext({ game }))).toEqual([
      { topic: 'sql', percent: 40 },
      { topic: 'python', percent: 60 },
    ]);
  });

  it('suggests unfinished items for the weakest topics, quizzes first', () => {
    const ctx = todayContext({ entries, game, items: { 'quiz:sql-2': progress(100, NOW) } });
    expect(suggestedItems(ctx).map((i) => [i.key, i.note])).toEqual([
      ['quiz:sql-1', 'Practise SQL: 40 % of your answers right so far'],
      ['cards:sql-pack', 'Practise SQL: 40 % of your answers right so far'],
      ['quiz:python-1', 'Practise Python: 60 % of your answers right so far'],
    ]);
  });

  it('suggests nothing without weak topics', () => {
    expect(suggestedItems(todayContext({ entries }))).toEqual([]);
  });
});
