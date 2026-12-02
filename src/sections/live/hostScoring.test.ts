import { describe, expect, it } from 'vitest';
import { optionId as o } from '../../content/quiz/ids';
import { parseQuiz } from '../../content/quiz/parse';
import { splitQuiz } from '../../content/quiz/split';
import type { LiveSession } from '../../data/liveModel';
import type { LiveResponseDoc, Participant } from '../../data/schemas';
import { SAMPLE } from '../../test/quizSample';
import { liveAttempts, scoreCurrentQuestion, timeFor } from './hostScoring';

const { item, key } = splitQuiz(parseQuiz(SAMPLE, 'quizzes/x.md').quiz!, 'en');
const session = (over: Partial<LiveSession> = {}): LiveSession => ({
  id: 's1',
  contentKey: item.key,
  title: item.title,
  batchIds: ['b1'],
  hostUid: 'teacher',
  createdAt: 0,
  settings: { resultsMode: 'each', leaderboard: true, speedPoints: false, timePerQuestion: 30, qna: false, reactions: false },
  questionIds: ['s-01', 'q-71c0', 'q-po01'],
  phase: 'closed',
  questionIndex: 1,
  questionId: 'q-71c0',
  questionOpenedAt: 10_000,
  questionTimeSec: 20,
  endedAt: null,
  avSecret: null,
  avHosts: [],
  ...over,
});
const participant = (uid: string, anonymous = false, guest = false): Participant => ({ uid, displayName: uid.toUpperCase(), anonymous, batchId: 'b1', joinedAt: null, guest });
const participants = [participant('ada'), participant('bob', true), participant('cleo')];
const response = (uid: string, questionId: string, answer: LiveResponseDoc['answer']): LiveResponseDoc => ({ uid, questionId, answer, answeredAt: 12_000 });
const responses = [response('ada', 'q-71c0', o('Clustering')), response('bob', 'q-71c0', o('Clustering')), response('cleo', 'q-71c0', o('Classification')), response('ada', 'q-po01', o('SQL'))];

describe('scoreCurrentQuestion', () => {
  it('adds the question to everyone’s points and ranks them', () => {
    const before = { ada: { points: { 'q-old': 500 }, correct: { 'q-old': true }, total: 500, rank: 1, updatedAt: null } };
    const { results, scores } = scoreCurrentQuestion(item, key, session(), participants, responses, before);
    expect(scores.ada).toEqual({ points: { 'q-old': 500, 'q-71c0': 1000 }, correct: { 'q-old': true, 'q-71c0': true }, total: 1500, rank: 1 });
    expect(scores.bob).toMatchObject({ total: 1000, rank: 2 });
    expect(scores.cleo).toEqual({ points: { 'q-71c0': 0 }, correct: { 'q-71c0': false }, total: 0, rank: 3 });
    // Bob hides from leaderboards.
    expect(results['q-71c0']).toMatchObject({
      participants: 3,
      key: { correct: [o('Clustering')] },
      stats: { answered: 3, correct: 2 },
      leaderboard: [{ name: 'ADA', points: 1500, rank: 1 }, { name: 'CLEO', points: 0, rank: 3 }],
    });
  });

  it('counts polls without points, and skips info slides', () => {
    const poll = scoreCurrentQuestion(item, key, session({ questionIndex: 2, questionId: 'q-po01', settings: { ...session().settings, leaderboard: false } }), participants, responses, {});
    expect(poll.scores.ada).toMatchObject({ points: {}, total: 0 });
    expect(poll.results['q-po01']).toMatchObject({ leaderboard: null, stats: { answered: 1 } });
    expect(scoreCurrentQuestion(item, key, session({ questionIndex: 0, questionId: 's-01' }), participants, responses, {})).toEqual({ results: {}, scores: {} });
  });

  it('uses the question’s own time, or the session’s', () => {
    expect(timeFor(item.questions.find((q) => q.id === 'q-71c0'), session())).toBe(20);
    expect(timeFor(item.questions.find((q) => q.id === 'q-po01'), session())).toBe(30);
    expect(timeFor(item.questions.find((q) => q.id === 's-01'), session())).toBeNull();
  });
});

describe('liveAttempts', () => {
  it('scores each participant’s answers like a quiz, with live points and rank', () => {
    const attempts = liveAttempts(item, key, session(), participants, responses, { ada: { total: 1000 }, bob: { total: 1000 }, cleo: { total: 0 } });
    expect(attempts.find((a) => a.uid === 'ada')).toMatchObject({ points: 2, maxPoints: 2, percent: 100, answered: 2, answerable: 2, livePoints: 1000, rank: 1, answers: { 'q-71c0': o('Clustering'), 'q-po01': o('SQL') } });
    expect(attempts.find((a) => a.uid === 'bob')).toMatchObject({ points: 2, rank: 1, answered: 1 });
    expect(attempts.find((a) => a.uid === 'cleo')).toMatchObject({ points: 0, percent: 0, livePoints: 0, rank: 3 });
  });
});
