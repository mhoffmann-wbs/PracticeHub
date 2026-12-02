import { describe, expect, it } from 'vitest';
import { toCelebrate } from './celebration';

describe('toCelebrate', () => {
  it('celebrates badges earned since the page loaded, once', () => {
    expect(toCelebrate(['a', 'b', 'c'], new Set(['a']), new Set(['b']))).toEqual(['c']);
  });

  it('celebrates nothing when every badge was stored before', () => {
    expect(toCelebrate(['a'], new Set(['a']), new Set())).toEqual([]);
  });
});
