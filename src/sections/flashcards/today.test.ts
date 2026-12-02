import { describe, expect, it } from 'vitest';
import { DAY, entry, NOW, progress, todayContext } from '../../test/today';
import type { CardStates } from './srs';
import { cardsDueItems, packsToCheck } from './today';

const review = (due: number) => ({ v: { due, s: 1, d: 5, sd: 1, r: 1, l: 0, ls: 0, st: 2, lr: due - DAY, f: due - DAY } });
const END_OF_DAY = new Date(2026, 11, 3).getTime();

describe('flashcards due today', () => {
  const entries = [entry('cards:due-now'), entry('cards:due-tonight'), entry('cards:due-later'), entry('cards:unreviewed'), entry('cards:old-summary'), entry('cards:not-started')];
  const items = {
    'cards:due-now': progress(10, NOW, { nextDueAt: NOW - DAY }),
    'cards:due-tonight': progress(10, NOW, { nextDueAt: NOW + 6 * 3_600_000 }),
    'cards:due-later': progress(10, NOW, { nextDueAt: NOW + 3 * DAY }),
    'cards:unreviewed': progress(0, NOW, { nextDueAt: null }),
    'cards:old-summary': progress(10, NOW),
  };

  it('checks started packs with cards due by tonight, and packs whose summary has no due time yet', () => {
    expect(packsToCheck(todayContext({ entries, items }), END_OF_DAY).map((e) => e.key)).toEqual(['cards:due-now', 'cards:due-tonight', 'cards:old-summary']);
  });

  it('counts due cards per pack, most first, with "Study all due" on top', () => {
    const states = (...dues: number[]): CardStates => Object.fromEntries(dues.map((due, i) => [`c${i}`, review(due)]));
    const packs = [
      { entry: entries[0]!, states: states(NOW - DAY, NOW - 1000, NOW + 2 * DAY) },
      { entry: entries[1]!, states: states(NOW + 3_600_000, NOW + 2 * 3_600_000, NOW + 3 * 3_600_000) },
      { entry: entries[4]!, states: states(NOW + 2 * DAY) },
    ];
    expect(cardsDueItems(todayContext({ entries }), packs, END_OF_DAY).map((i) => [i.title, i.note, i.href, i.primary])).toEqual([
      ['Study all due: 5 cards', undefined, '/flashcards/due', true],
      ['Title due-tonight', '3 cards due', '/cards/due-tonight?mode=study', undefined],
      ['Title due-now', '2 cards due', '/cards/due-now?mode=study', undefined],
    ]);
  });

  it('lists nothing when no card is due', () => {
    expect(cardsDueItems(todayContext({ entries }), [{ entry: entries[0]!, states: {} }], END_OF_DAY)).toEqual([]);
  });
});
