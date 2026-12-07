import { describe, expect, it } from 'vitest';
import { optionId as o } from '../../content/quiz/ids';
import { parseQuiz } from '../../content/quiz/parse';
import { splitQuiz } from '../../content/quiz/split';
import type { LiveSession } from '../../data/liveModel';
import type { LiveResponseDoc, Participant } from '../../data/schemas';
import { SAMPLE } from '../../test/quizSample';
import { currentTeamVotes, gameAfterQuestion, liveAttempts, scoreCurrentQuestion, timeFor, withPresentTeams } from './hostScoring';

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
  public: false,
  avOff: false,
  removed: [],
  teams: [],
  teamOf: {},
  game: { scores: {}, rounds: {} },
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

  it('measures speed against the question’s own limit, not the extended one', () => {
    const speedy = (questionTimeSec: number) =>
      scoreCurrentQuestion(item, key, session({ questionTimeSec, settings: { ...session().settings, speedPoints: true } }), participants, responses, {}).scores.ada!.total;
    // Ada answered 2 s into a 30 s question; "+ time" makes it 45 s.
    expect(speedy(45)).toBe(speedy(30));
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

describe('team games', () => {
  const teams = [
    { id: 't1', name: 'Pandas', color: 'blue' as const },
    { id: 't2', name: 'Lambdas', color: 'orange' as const },
  ];
  const teamSession = (over: Partial<LiveSession> = {}) =>
    session({ settings: { ...session().settings, game: { mode: 'teams' } }, teams, teamOf: { ada: 't1', bob: 't1', cleo: 't2' }, ...over });

  it('scores each team by its majority when the host leaves a question', () => {
    const game = gameAfterQuestion(item, key, teamSession(), responses)!;
    expect(game.scores).toEqual({ t1: 1000, t2: 0 });
    expect(game.rounds['q-71c0']).toMatchObject({ t1: { correct: true, answered: 2 }, t2: { correct: false, answered: 1 } });
    expect(gameAfterQuestion(item, key, session(), responses)).toBeUndefined();
  });

  it("shows each team its members' votes while the question is open", () => {
    expect(currentTeamVotes(item, teamSession({ phase: 'open' }), responses)).toEqual({
      t1: { counts: { [`o:${o('Clustering')}`]: 2 }, answered: 2, members: 2 },
      t2: { counts: { [`o:${o('Classification')}`]: 1 }, answered: 1, members: 1 },
    });
  });

  it("adds each player's team result to their attempt", () => {
    const s = teamSession();
    const attempts = liveAttempts(item, key, s, participants, responses, {}, { scores: { t1: 2000, t2: 1000 }, rounds: {} });
    expect(attempts.find((a) => a.uid === 'bob')?.game).toEqual({ mode: 'teams', team: 't1', teamName: 'Pandas', teamRank: 1, teamPoints: 2000, won: true });
    expect(attempts.find((a) => a.uid === 'cleo')?.game).toMatchObject({ team: 't2', teamRank: 2, won: false });
    expect(liveAttempts(item, key, session(), participants, responses, {})[0]?.game).toBeUndefined();
  });
});

describe('confidence bets', () => {
  it('multiplies the points by the bet, costs points for a wrong bet, and keeps the bets in the attempts', () => {
    const s = session({ settings: { ...session().settings, bets: true } });
    const withBets = [{ ...response('ada', 'q-71c0', o('Clustering')), bet: 3 }, { ...response('cleo', 'q-71c0', o('Classification')), bet: 2 }, response('bob', 'q-71c0', o('Clustering'))];
    const { scores, results } = scoreCurrentQuestion(item, key, s, participants, withBets, {});
    expect([scores.ada?.total, scores.cleo?.total, scores.bob?.total]).toEqual([3000, -1000, 1000]);
    expect(results['q-71c0']?.stats).toMatchObject({ bets: { 3: { n: 1, c: 1 }, 2: { n: 1, c: 0 }, 1: { n: 1, c: 1 } } });
    expect(liveAttempts(item, key, s, participants, withBets, {}).find((a) => a.uid === 'cleo')?.bets).toEqual({ 'q-71c0': 2 });
  });
});

describe('team race', () => {
  it('moves each team by the share of its members who were right, as long as the scorable questions', () => {
    const s = session({
      settings: { ...session().settings, game: { mode: 'race', look: 'track' } },
      teams: [
        { id: 't1', name: 'Pandas', color: 'blue' },
        { id: 't2', name: 'Lambdas', color: 'orange' },
      ],
      teamOf: { ada: 't1', bob: 't1', cleo: 't2' },
    });
    const game = gameAfterQuestion(item, key, s, responses)!;
    // Ada and Bob right (Pandas 2 of 2), Cleo wrong; the session has one scorable question (the other is a poll),
    // so the track is 1 long and Pandas cross the line.
    expect(game.race).toMatchObject({ look: 'track', length: 1, positions: { t1: 1, t2: 0 }, winner: 't1' });
    expect(game.scores).toEqual({ t1: 100, t2: 0 });
  });
});

describe('boss fight', () => {
  it("hits the boss with every right answer and keeps each player's damage for their attempt", () => {
    const s = session({ settings: { ...session().settings, leaderboard: false, game: { mode: 'boss', monster: 'gremlin' } } });
    const game = gameAfterQuestion(item, key, s, responses, 3)!;
    // Ada and Bob right (100 each), Cleo wrong; tuned for 3 players and 1 scorable question.
    expect(game.boss).toMatchObject({ monster: 'gremlin', maxHp: 190, hp: 0, result: 'won', dealt: { ada: 100, bob: 100 } });
    const attempt = liveAttempts(item, key, s, participants, responses, {}, game).find((a) => a.uid === 'ada');
    expect(attempt?.game).toEqual({ mode: 'boss', team: 'class', teamName: '', teamRank: 1, teamPoints: 100, won: true });
  });
});

describe('withPresentTeams', () => {
  it('leaves out of the teams whoever is no longer in the session', () => {
    const s = session({ teams: [{ id: 'red', name: 'Red', color: 'orange' }], teamOf: { ada: 'red', bob: 'red', gone: 'red' } });
    expect(withPresentTeams(s, participants).teamOf).toEqual({ ada: 'red', bob: 'red' });
    expect(withPresentTeams(session(), participants)).toEqual(session());
  });
});
