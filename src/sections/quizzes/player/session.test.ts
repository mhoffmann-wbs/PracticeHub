import { describe, expect, it } from 'vitest';
import { parseQuiz } from '../../../content/quiz/parse';
import { splitQuiz } from '../../../content/quiz/split';
import { SAMPLE } from '../../../test/quizSample';
import { newAttemptState } from './session';

const { item } = splitQuiz(parseQuiz(SAMPLE, 'x.md').quiz!, 'en');

/** Deterministic "random" numbers for repeatable shuffles. */
function seeded(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

describe('newAttemptState', () => {
  it('shuffles options of choice questions and the items of ranking questions', () => {
    const state = newAttemptState(item, 'each', undefined, seeded(7));
    const multi = item.questions.find((q) => q.id === 'q-3f9a');
    const order = state.order['q-3f9a']!;
    expect([...order].sort()).toEqual(multi && 'options' in multi ? multi.options.map((o) => o.id).sort() : []);
    expect(Object.keys(state.order).sort()).toEqual(['q-3f9a', 'q-71c0', 'q-po01', 'q-rk01'].sort());
    // Different seeds give different orders for the 3-item ranking at least once.
    const orders = new Set([1, 2, 3, 4, 5, 6].map((s) => newAttemptState(item, 'each', undefined, seeded(s)).order['q-rk01']!.join()));
    expect(orders.size).toBeGreaterThan(1);
  });

  it('keeps the option order when the quiz says so, but still shuffles rankings', () => {
    const state = newAttemptState({ ...item, shuffleOptions: false }, 'end', undefined, seeded(3));
    expect(state.order['q-3f9a']).toBeUndefined();
    expect(state.order['q-rk01']).toBeDefined();
    expect(state.feedback).toBe('end');
  });

  it('can contain only some questions (retrying the wrong ones)', () => {
    const state = newAttemptState(item, 'each', ['q-nm01', 'q-71c0']);
    expect(state.questionIds).toEqual(['q-71c0', 'q-nm01']);
    expect(state.index).toBe(0);
  });
});
