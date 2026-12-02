import { describe, expect, it } from 'vitest';
import { bingoLines, bingoQuestion, makeCard, markedBy, NOT_ON_CARD, rightText, tapToAnswer } from './bingo';
import type { ItemQuestion } from './model';

const single = { id: 'q1', type: 'single', title: 'Sorts rows?', options: [{ id: 'a', text: 'ORDER BY' }, { id: 'b', text: 'GROUP BY' }], poll: false } as ItemQuestion;
const number = { id: 'q2', type: 'number', title: 'How many?' } as ItemQuestion;
const seeded = (seed: number) => () => {
  seed = (seed * 9301 + 49297) % 233280;
  return seed / 233280;
};

describe('bingo', () => {
  it('plays single choice with one right option and numbers', () => {
    expect(bingoQuestion(single, { correct: ['a'] })).toBe(true);
    expect(bingoQuestion(single, { correct: ['a', 'b'] })).toBe(false);
    expect(bingoQuestion(number, { answer: 42 })).toBe(true);
    expect(rightText(single, { correct: ['a'] })).toBe('ORDER BY');
  });

  it('makes different cards with every right answer when they fit, and a free centre on 5×5', () => {
    const rights = ['A', 'B', 'C', 'D', 'E'];
    const distractors = Array.from({ length: 20 }, (_, i) => `x${i}`);
    const card = makeCard(rights, distractors, 4, seeded(1));
    expect(card).toHaveLength(16);
    expect(rights.every((r) => card.includes(r))).toBe(true);
    expect(new Set(card).size).toBe(16);
    expect(makeCard(rights, distractors, 4, seeded(2))).not.toEqual(card);
    const big = makeCard(rights, distractors, 5, seeded(3));
    expect(big).toHaveLength(25);
    expect(big[12]).toBe('');
    // More right answers than cells: only some of them, so "not on my card" can be right.
    const many = makeCard(Array.from({ length: 30 }, (_, i) => `r${i}`), [], 4, seeded(4));
    expect(many.filter((c) => c.startsWith('r'))).toHaveLength(16);
  });

  it('turns a tap into an answer, and "not on my card" is right only when it isn’t', () => {
    const key = { correct: ['a'] };
    expect(tapToAnswer(single, key, ['ORDER BY'], 'ORDER BY')).toBe('a');
    expect(tapToAnswer(single, key, ['ORDER BY'], 'GROUP BY')).toBe('b');
    expect(tapToAnswer(single, key, ['ORDER BY'], NOT_ON_CARD)).toBeNull();
    expect(tapToAnswer(single, key, ['GROUP BY'], NOT_ON_CARD)).toBe('a');
    expect(tapToAnswer(number, { answer: 42 }, ['42'], '42')).toBe(42);
    expect(markedBy(single, key, ['x', 'ORDER BY'], 'ORDER BY')).toBe(1);
    expect(markedBy(single, key, ['x', 'GROUP BY'], 'GROUP BY')).toBeUndefined();
  });

  it('counts complete rows, columns and diagonals', () => {
    expect(bingoLines([0, 1, 2, 3], 4)).toBe(1);
    expect(bingoLines([0, 5, 10, 15, 3, 7, 11], 4)).toBe(2);
    // The free centre counts on 5×5.
    expect(bingoLines([10, 11, 13, 14], 5)).toBe(1);
    expect(bingoLines([], 5)).toBe(0);
    // Empty cells (a short quiz) are free.
    expect(bingoLines([0], 4, ['A', '', '', '', ...Array(12).fill('x')])).toBe(1);
    expect(makeCard(['A'], [], 4, seeded(5)).filter((c) => c === '')).toHaveLength(15);
  });
});
