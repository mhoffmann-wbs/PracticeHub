import { describe, expect, it } from 'vitest';
import { SAMPLE } from '../../test/quizSample';
import { optionId } from './ids';
import { parseQuiz } from './parse';
import { rescoreAttempts, type StoredAttempt } from './results';
import { splitQuiz } from './split';

const { item, key } = splitQuiz(parseQuiz(SAMPLE, 'quizzes/x.md').quiz!, 'en');
const order = key.questions['q-rk01']!.order!;
const o = optionId;

// A fixture of submitted answers: the stored points are what each browser claimed.
const attempts: StoredAttempt[] = [
  {
    id: 'ada-1',
    uid: 'ada',
    submittedAt: 1000,
    points: 6,
    answers: { 'q-3f9a': [o('Clustering data into groups'), o('Identifying anomalies in the dataset')], 'q-71c0': o('Clustering'), 'q-rk01': order, 'q-tx01': 'Inertia.', 'q-nm01': 4.4 },
  },
  { id: 'bob-1', uid: 'bob', submittedAt: 1000, points: 6, answers: { 'q-71c0': o('Clustering') } },
  {
    // Bob's latest attempt, with a faked score.
    id: 'bob-2',
    uid: 'bob',
    submittedAt: 2000,
    points: 6,
    answers: { 'q-3f9a': [o('Clustering data into groups')], 'q-71c0': o('Classification'), 'q-rk01': [order[1], order[0], order[2]], 'q-tx01': 'wcss', 'q-nm01': 5, 'q-po01': o('SQL') },
  },
  { id: 'cleo-1', uid: 'cleo', submittedAt: 1500, points: 0, answers: { 'q-71c0': 'o-gone00', 'q-po01': o('Python'), 'q-wc01': ['Scaling', 'size'], 'q-sc01': 4, 'q-xx99': 'removed question' } },
];

describe('rescoreAttempts', () => {
  const { students, questions } = rescoreAttempts(item, key, attempts);
  const byUid = Object.fromEntries(students.map((s) => [s.uid, s]));

  it('scores every student’s latest attempt with the key', () => {
    expect(students.map((s) => s.uid)).toEqual(['ada', 'bob', 'cleo']);
    expect(byUid.ada).toMatchObject({ attemptId: 'ada-1', attempts: 1, adjusted: false, result: { points: 6, maxPoints: 6, percent: 100 } });
    // Rank partly right (1 of 3 in place) and the text answer: 1.33 of 6.
    expect(byUid.bob).toMatchObject({ attemptId: 'bob-2', attempts: 2, adjusted: true, result: { points: 1.33, maxPoints: 6, percent: 22 } });
    // Cleo's answer to q-71c0 names an option replaced since: it doesn't count (2 points less).
    expect(byUid.cleo).toMatchObject({ adjusted: false, result: { points: 0, maxPoints: 4, answered: 4 } });
  });

  it('counts answers per question', () => {
    expect(questions['q-71c0']).toEqual({ answered: 2, correct: 1, options: { [o('Classification')]: 1, [o('Clustering')]: 1 } });
    expect(questions['q-3f9a']).toMatchObject({ answered: 2, correct: 1, options: { [o('Clustering data into groups')]: 2, [o('Identifying anomalies in the dataset')]: 1, [o('Training a classifier on labelled data')]: 0 } });
    expect(questions['q-po01']).toEqual({ answered: 2, correct: 0, options: { [o('Python')]: 1, [o('SQL')]: 1 } });
    expect(questions['q-tx01']).toEqual({ answered: 2, correct: 2, values: { inertia: 1, wcss: 1 } });
    expect(questions['q-nm01']).toEqual({ answered: 2, correct: 1, values: { '4.4': 1, '5': 1 } });
    expect(questions['q-wc01']).toEqual({ answered: 1, correct: 0, values: { scaling: 1, size: 1 } });
    expect(questions['q-rk01']).toEqual({ answered: 2, correct: 1, positions: { [order[0]!]: 1.5, [order[1]!]: 1.5, [order[2]!]: 3 } });
    expect(questions['s-01']).toBeUndefined();
    expect(questions['q-xx99']).toBeUndefined();
  });
});
