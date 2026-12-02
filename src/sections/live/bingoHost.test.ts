import { describe, expect, it } from 'vitest';
import { NOT_ON_CARD } from '../../content/quiz/bingo';
import type { QuizItem, QuizKey } from '../../content/quiz/model';
import type { LiveSession } from '../../data/liveModel';
import type { LiveResponseDoc } from '../../data/schemas';
import { bingoPool, markQuestion, newCards, tapsAsAnswers } from './bingoHost';

const item = {
  questions: [
    { id: 'q1', type: 'single', title: 'Sorts?', options: [{ id: 'a', text: 'ORDER BY' }, { id: 'b', text: 'GROUP BY' }], poll: false },
    { id: 'q2', type: 'number', title: 'Bits in a byte?' },
    { id: 'q3', type: 'wordcloud', title: 'A word', max: 3 },
  ],
} as unknown as QuizItem;
const key = { key: 'quiz:x', questions: { q1: { correct: ['a'] }, q2: { answer: 8 } } } as QuizKey;
const session = { questionIds: ['q1', 'q2', 'q3'], questionId: 'q1', settings: { game: { mode: 'bingo', size: 4 } }, game: { scores: {}, rounds: {} } } as unknown as LiveSession;
const tap = (uid: string, questionId: string, answer: string): LiveResponseDoc => ({ uid, questionId, answer, answeredAt: 0 });

describe('bingo on the host', () => {
  it('builds the pool from the bingo questions and cards for new players', () => {
    expect(bingoPool(item, key, session)).toEqual({ rights: ['ORDER BY', '8'], distractors: ['GROUP BY'] });
    const cards = newCards(['ada', 'bob'], { bob: { cells: ['x'], marked: [] } }, bingoPool(item, key, session), 4);
    expect(Object.keys(cards)).toEqual(['ada']);
    expect(cards.ada?.cells).toHaveLength(16);
  });

  it('scores taps as answers on each card, marks right taps and finds bingos', () => {
    const cards = {
      ada: { cells: ['ORDER BY', '8', 'c', 'd', ...Array.from({ length: 12 }, (_, i) => `x${i}`)], marked: [1, 2, 3] },
      bob: { cells: ['GROUP BY', ...Array.from({ length: 15 }, (_, i) => `y${i}`)], marked: [] },
    };
    const responses = [tap('ada', 'q1', 'ORDER BY'), tap('bob', 'q1', NOT_ON_CARD)];
    // Bob's card doesn't have ORDER BY, so "not on my card" is right.
    expect(tapsAsAnswers(item, key, cards, responses).map((r) => [r.uid, r.answer])).toEqual([
      ['ada', 'a'],
      ['bob', 'a'],
    ]);
    const { cards: changed, bingo } = markQuestion(item, key, session, cards, responses);
    expect(changed).toEqual({ ada: { ...cards.ada, marked: [1, 2, 3, 0] } });
    expect(bingo.winners).toEqual([{ uid: 'ada', questionId: 'q1', lines: 1 }]);
  });
});
