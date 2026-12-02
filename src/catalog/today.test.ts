import { afterEach, describe, expect, it } from 'vitest';
import { writeStored } from '../lib/storage';
import { materialsToday } from '../sections/materials/today';
import { quizzesToday } from '../sections/quizzes/today';
import { warmupsToday } from '../sections/warmups/today';
import { DAY, entry, NOW, progress, todayContext } from '../test/today';
import { continueItems, inCourses } from './today';

// The "Continue" parts are plain functions (no React hooks), so they are called directly.

const entries = [entry('quiz:half'), entry('quiz:done'), entry('quiz:resumed'), entry('quiz:untouched'), entry('warmup:w1'), entry('warmup:w2'), entry('material:m1'), entry('material:opened')];
const items = {
  'quiz:half': progress(40, NOW - DAY),
  'quiz:done': progress(100, NOW - DAY),
  'warmup:w1': progress(60, NOW - 2 * DAY),
  'warmup:w2': progress(20, NOW - DAY),
  'material:m1': progress(45, NOW - DAY),
  'material:opened': progress(0, NOW - DAY),
};

afterEach(() => localStorage.clear());

describe('continue', () => {
  it('lists started, unfinished items of a type, most recent first', () => {
    const ctx = todayContext({ entries, items });
    expect(continueItems(ctx, 'warmup').map((i) => i.key)).toEqual(['warmup:w2', 'warmup:w1']);
    expect(warmupsToday.useItems(ctx)!.map((i) => i.note)).toEqual(['20 % of the tasks solved', '60 % of the tasks solved']);
  });

  it('lists material half read, not merely opened', () => {
    expect(materialsToday.useItems(todayContext({ entries, items }))).toEqual([
      { id: 'continue:material:m1', key: 'material:m1', group: 'continue', type: 'material', title: 'Title m1', href: '/material/m1', note: '45 % read', rank: -(NOW - DAY) },
    ]);
  });

  it('lists quizzes in progress and attempts under way in this browser', () => {
    writeStored('attempt.quiz:resumed', { questionIds: ['a', 'b', 'c'], order: {}, answers: { a: 'x' }, checked: [], index: 1, feedback: 'end', startedAt: NOW });
    expect(quizzesToday.useItems(todayContext({ entries, items }))!.map((i) => [i.key, i.note])).toEqual([
      ['quiz:resumed', 'Attempt under way: 1 of 3 answered'],
      ['quiz:half', '40 % done'],
    ]);
  });

  it('keeps entries for the student’s courses', () => {
    expect(inCourses(entry('quiz:a', { courses: ['data-science'] }), ['data-science'])).toBe(true);
    expect(inCourses(entry('quiz:a', { courses: ['cloud-computing'] }), ['data-science'])).toBe(false);
    expect(inCourses(entry('quiz:a', { courses: ['cloud-computing'] }), [])).toBe(true);
  });
});
