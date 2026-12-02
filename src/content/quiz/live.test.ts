import { describe, expect, it } from 'vitest';
import { SAMPLE } from '../../test/quizSample';
import { optionId as o } from './ids';
import { betPoints, calibration, leaderboard, livePoints, rankings, scoreLiveQuestion } from './live';
import { parseQuiz } from './parse';
import { foldWord } from './results';
import { splitQuiz } from './split';

const { item, key } = splitQuiz(parseQuiz(SAMPLE, 'quizzes/x.md').quiz!, 'en');
const question = (id: string) => item.questions.find((q) => q.id === id)!;
const timing = { openedAt: 10_000, timeSec: 20, speedPoints: true };

describe('livePoints', () => {
  it('gives 1000 for an instant answer and 500 at the buzzer', () => {
    expect(livePoints(1, 0, timing)).toBe(1000);
    expect(livePoints(1, 10_000, timing)).toBe(750);
    expect(livePoints(1, 20_000, timing)).toBe(500);
    expect(livePoints(1, 99_000, timing)).toBe(500);
  });

  it('gives 1000 per right answer without speed points, scaled by partial scoring', () => {
    expect(livePoints(1, 15_000, { ...timing, speedPoints: false })).toBe(1000);
    expect(livePoints(0.5, 0, { ...timing, speedPoints: false })).toBe(500);
    expect(livePoints(0, 0, timing)).toBe(0);
  });
});

describe('scoreLiveQuestion', () => {
  it('scores right answers by speed and counts the options', () => {
    const r = scoreLiveQuestion(question('q-71c0'), key.questions['q-71c0'], [
      { uid: 'ada', answer: o('Clustering'), answeredAt: 12_000 },
      { uid: 'bob', answer: o('Classification'), answeredAt: 11_000 },
      { uid: 'cleo', answer: o('Clustering'), answeredAt: 30_000 },
    ], timing);
    expect(r.points).toEqual({ ada: 950, bob: 0, cleo: 500 });
    expect(r.correct).toEqual({ ada: true, bob: false, cleo: true });
    expect(r.stats).toEqual({ answered: 3, correct: 2, options: { [o('Classification')]: 1, [o('Clustering')]: 2 } });
  });

  it('gives no points for polls and word clouds, and folds word-cloud entries', () => {
    const r = scoreLiveQuestion(question('q-wc01'), undefined, [
      { uid: 'ada', answer: ['Clusters', 'centroid'], answeredAt: 11_000 },
      { uid: 'bob', answer: ['cluster '], answeredAt: 11_000 },
    ], timing);
    expect(r.points).toEqual({});
    expect(r.stats.values).toEqual({ cluster: 2, centroid: 1 });
  });

  it('averages the positions of ranked items', () => {
    const order = key.questions['q-rk01']!.order!;
    const r = scoreLiveQuestion(question('q-rk01'), key.questions['q-rk01'], [
      { uid: 'ada', answer: order, answeredAt: 10_000 },
      { uid: 'bob', answer: [order[2]!, order[1]!, order[0]!], answeredAt: 10_000 },
    ], timing);
    // Partial scoring: Bob has the middle step in place (1/3, rounded like the quiz score).
    expect(r.points).toEqual({ ada: 1000, bob: 330 });
    expect(r.stats.positions).toEqual({ [order[0]!]: 2, [order[1]!]: 2, [order[2]!]: 2 });
  });
});

describe('standings', () => {
  it('ranks ties together', () => {
    expect(rankings({ ada: 3000, bob: 1000, cleo: 3000, dan: 0 })).toEqual({ ada: 1, cleo: 1, bob: 3, dan: 4 });
  });

  it('leaves students who hide themselves off the leaderboard', () => {
    const players = { ada: { name: 'Ada', anonymous: false }, bob: { name: 'Bob', anonymous: true }, cleo: { name: 'Cleo', anonymous: false } };
    expect(leaderboard({ ada: 1000, bob: 3000, cleo: 2000 }, players)).toEqual([
      { name: 'Cleo', points: 2000, rank: 2 },
      { name: 'Ada', points: 1000, rank: 3 },
    ]);
  });

  it('marks guests on the leaderboard', () => {
    const players = { ada: { name: 'Ada', anonymous: false }, owl: { name: 'Night Owl', anonymous: false, guest: true } };
    expect(leaderboard({ ada: 1000, owl: 2000 }, players)).toEqual([
      { name: 'Night Owl', points: 2000, rank: 1, guest: true },
      { name: 'Ada', points: 1000, rank: 2 },
    ]);
  });
});

describe('foldWord', () => {
  it('folds case, spaces and a plural s', () => {
    expect(['Clusters', ' cluster', 'CLUSTER'].map(foldWord)).toEqual(['cluster', 'cluster', 'cluster']);
    expect(['class', 'bus', 'analysis', 'its'].map(foldWord)).toEqual(['class', 'bus', 'analysis', 'its']);
  });
});

describe('confidence bets', () => {
  it('multiplies right answers by the bet; a wrong answer costs the points times (bet − 1)', () => {
    expect(betPoints(800, true, 3)).toBe(2400);
    expect(betPoints(0, false, 3)).toBe(-2000);
    expect(betPoints(0, false, 1)).toBe(0);
    expect(betPoints(0, false, undefined)).toBe(0);
    // Partly right keeps its points, without the bet.
    expect(betPoints(500, false, 3)).toBe(500);
  });

  it('counts how often answers at each bet were right', () => {
    expect(calibration([{ bet: 3, correct: true }, { bet: 3, correct: false }, { bet: 1, correct: true }])).toEqual({ 3: { n: 2, c: 1 }, 1: { n: 1, c: 1 } });
  });
});
