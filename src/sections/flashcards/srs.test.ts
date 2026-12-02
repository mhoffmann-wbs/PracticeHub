import { describe, expect, it } from 'vitest';
import { isLearned, learnedPercent, mixedQueue, newToday, nextDue, packStats, preview, rate, studyQueue, type CardStates } from './srs';

const DAY = 86_400_000;
const now = new Date(2026, 11, 2, 10, 0).getTime();

describe('spaced repetition', () => {
  it('schedules a new card by rating, keeping when it was first seen', () => {
    const good = rate(undefined, 3, now);
    expect(good.v).toMatchObject({ r: 1, st: 1, f: now, lr: now });
    expect(good.v!.due).toBeGreaterThan(now);
    const later = rate(good, 3, good.v!.due);
    expect(later.v).toMatchObject({ r: 2, st: 2, f: now });
    expect(later.v!.due - good.v!.due).toBeGreaterThanOrEqual(DAY);
    // Again comes back sooner than Easy.
    const p = preview(undefined, now);
    expect(p[1]).toBeLessThan(p[3]);
    expect(p[3]).toBeLessThan(p[4]);
  });

  it('counts a card as learned once its stability passes 21 days', () => {
    let state = rate(undefined, 3, now);
    let t = now;
    while (!isLearned(state)) {
      t = state.v!.due;
      state = rate(state, 3, t);
    }
    expect(state.v!.s).toBeGreaterThan(21);
    expect(t - now).toBeLessThan(60 * DAY);
  });

  it('queues due cards first, then new cards up to the daily limit, then learning cards coming up', () => {
    const states: CardStates = {
      overdue: { v: { ...rate(undefined, 4, now - 30 * DAY).v!, due: now - 2 * DAY, st: 2 } },
      due: { v: { ...rate(undefined, 4, now - 30 * DAY).v!, due: now - DAY, st: 2 } },
      soon: { v: { ...rate(undefined, 1, now).v!, due: now + 5 * 60_000, st: 1 } },
      later: { v: { ...rate(undefined, 4, now - 30 * DAY).v!, due: now + 5 * DAY, st: 2 } },
      browsed: { k: true },
    };
    const ids = ['overdue', 'later', 'n1', 'due', 'n2', 'soon', 'n3', 'browsed'];
    // "soon" was first seen today, so two new cards are left of a limit of 3.
    expect(newToday(states, now)).toBe(1);
    expect(studyQueue(ids, states, now, 3)).toEqual(['overdue', 'due', 'n1', 'n2', 'soon']);
    expect(studyQueue(ids, states, now, 1)).toEqual(['overdue', 'due', 'soon']);
    expect(packStats(ids, states, now)).toEqual({ total: 8, learned: 0, due: 2, unseen: 4, nextDue: now + 5 * 60_000 });
    expect(learnedPercent({ total: 8, learned: 2, due: 0, unseen: 0, nextDue: null })).toBe(25);
  });
});

describe('several packs', () => {
  const NOW = Date.UTC(2026, 11, 2, 12);
  const due = (at: number) => ({ v: { due: at, s: 1, d: 5, sd: 1, r: 1, l: 0, ls: 0, st: 2, lr: at - 86_400_000, f: at - 86_400_000 } });

  it('merges the packs’ due cards by due time, without new cards when the limit is 0', () => {
    const a = { ids: ['a1', 'a2', 'a3'], states: { a1: due(NOW - 3000), a2: due(NOW - 1000) } as CardStates, newPerDay: 0 };
    const b = { ids: ['b1', 'b2'], states: { b1: due(NOW - 2000), b2: due(NOW + 86_400_000) } as CardStates, newPerDay: 0 };
    expect(mixedQueue([a, b], NOW)).toEqual([
      { pack: 0, id: 'a1' },
      { pack: 1, id: 'b1' },
      { pack: 0, id: 'a2' },
    ]);
  });

  it('keeps one pack’s own order, new cards included', () => {
    const a = { ids: ['a1', 'a2'], states: { a2: due(NOW - 1000) } as CardStates, newPerDay: 5 };
    expect(mixedQueue([a], NOW)).toEqual([
      { pack: 0, id: 'a2' },
      { pack: 0, id: 'a1' },
    ]);
  });

  it('finds the next due time of a pack', () => {
    expect(nextDue(['a', 'b', 'c'], { a: due(NOW + 5000), b: due(NOW - 5000) })).toBe(NOW - 5000);
    expect(nextDue(['a'], {})).toBeNull();
  });
});
