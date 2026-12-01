import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createProgressQueue, mergeChanges, type ProgressChange } from './progressQueue';

describe('mergeChanges', () => {
  it('keeps the latest values, adds up time and merges details', () => {
    expect(mergeChanges({ percent: 20, addTimeSec: 5, details: { a: 1 } }, { percent: 40, addTimeSec: 7, details: { b: 2 } })).toEqual({
      percent: 40,
      addTimeSec: 12,
      details: { a: 1, b: 2 },
    });
    expect(mergeChanges({ completed: true }, { addTimeSec: 3 })).toEqual({ completed: true, addTimeSec: 3 });
  });
});

describe('progress queue', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const setup = () => {
    const writes: [string, ProgressChange][] = [];
    const queue = createProgressQueue({ write: async (key, _type, change) => void writes.push([key, change]), now: () => Date.now() });
    return { writes, queue };
  };

  it('writes the first change at once, then at most once per 30 seconds per item', async () => {
    const { writes, queue } = setup();
    queue.add('material:a', 'material', { percent: 10 });
    await vi.advanceTimersByTimeAsync(0);
    expect(writes).toEqual([['material:a', { percent: 10, addTimeSec: 0 }]]);

    for (let i = 0; i < 10; i++) {
      queue.add('material:a', 'material', { percent: 20 + i, addTimeSec: 3 });
      await vi.advanceTimersByTimeAsync(1_000);
    }
    expect(writes).toHaveLength(1);

    await vi.advanceTimersByTimeAsync(20_000);
    expect(writes).toHaveLength(2);
    expect(writes[1]).toEqual(['material:a', { percent: 29, addTimeSec: 30 }]);
  });

  it('keeps items independent and writes at most twice per minute under constant activity', async () => {
    const { writes, queue } = setup();
    for (let s = 0; s < 120; s++) {
      queue.add('material:a', 'material', { addTimeSec: 1 });
      if (s === 5) queue.add('material:b', 'material', { percent: 50 });
      await vi.advanceTimersByTimeAsync(1_000);
    }
    const forA = writes.filter(([key]) => key === 'material:a');
    expect(forA.length).toBeLessThanOrEqual(5); // first write at once, then one per 30 s
    expect(writes.filter(([key]) => key === 'material:b')).toHaveLength(1);

    // No time is lost: what was written plus what the final flush writes adds up to 120 s.
    await queue.flushAll();
    const total = writes.filter(([key]) => key === 'material:a').reduce((sum, [, c]) => sum + (c.addTimeSec ?? 0), 0);
    expect(total).toBe(120);
  });

  it('flushes pending changes on demand and loses no time', async () => {
    const { writes, queue } = setup();
    queue.add('material:a', 'material', { addTimeSec: 4 });
    await vi.advanceTimersByTimeAsync(0);
    queue.add('material:a', 'material', { addTimeSec: 6, completed: true });
    await queue.flushAll();
    expect(writes.map(([, c]) => c)).toEqual([{ addTimeSec: 4 }, { addTimeSec: 6, completed: true }]);
    expect(queue.hasPending('material:a')).toBe(false);
  });

  it('reports failed writes without stopping the queue', async () => {
    const errors: unknown[] = [];
    const queue = createProgressQueue({ write: async () => Promise.reject(new Error('denied')), onError: (e) => errors.push(e) });
    queue.add('material:a', 'material', {});
    await vi.advanceTimersByTimeAsync(0);
    expect(errors).toHaveLength(1);
  });
});
