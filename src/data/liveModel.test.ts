import { describe, expect, it } from 'vitest';
import { closesAt, closesAtLocal, freshNotices, nextAction, noteServerTime, resetClockOffset, resultsVisible, type LiveSession } from './liveModel';

const session = (over: Partial<LiveSession> = {}): LiveSession => ({
  id: 's1',
  contentKey: 'quiz:x',
  title: 'X',
  batchIds: ['b1'],
  hostUid: 'teacher',
  createdAt: 0,
  settings: { resultsMode: 'each', leaderboard: true, speedPoints: true, timePerQuestion: 30, qna: false, reactions: false },
  questionIds: ['intro', 'q1', 'q2'],
  phase: 'lobby',
  questionIndex: -1,
  questionId: null,
  questionOpenedAt: null,
  questionTimeSec: null,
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
const isInfo = (id: string) => id === 'intro';
const at = (index: number, phase: LiveSession['phase'], over: Partial<LiveSession> = {}) => session({ phase, questionIndex: index, questionId: ['intro', 'q1', 'q2'][index]!, ...over });

describe('nextAction', () => {
  it('walks through questions with results after each', () => {
    expect(nextAction(session(), isInfo)).toEqual({ kind: 'open', index: 0 });
    expect(nextAction(at(0, 'open'), isInfo)).toEqual({ kind: 'open', index: 1 });
    expect(nextAction(at(1, 'open'), isInfo)).toEqual({ kind: 'close' });
    expect(nextAction(at(1, 'closed'), isInfo)).toEqual({ kind: 'reveal' });
    expect(nextAction(at(1, 'revealed'), isInfo)).toEqual({ kind: 'open', index: 2 });
    expect(nextAction(at(2, 'revealed'), isInfo)).toEqual({ kind: 'final' });
    expect(nextAction(at(2, 'final'), isInfo)).toEqual({ kind: 'end' });
    expect(nextAction(at(2, 'ended'), isInfo)).toBeUndefined();
  });

  it('skips the reveal when results come at the end', () => {
    const end = { settings: { ...session().settings, resultsMode: 'end' as const } };
    expect(nextAction(at(1, 'closed', end), isInfo)).toEqual({ kind: 'open', index: 2 });
    expect(nextAction(at(2, 'closed', end), isInfo)).toEqual({ kind: 'final' });
  });
});

describe('session helpers', () => {
  it('knows when the open question closes', () => {
    expect(closesAt(at(1, 'open', { questionOpenedAt: 1000, questionTimeSec: 20 }))).toBe(21_000);
    expect(closesAt(at(0, 'open', { questionOpenedAt: 1000, questionTimeSec: null }))).toBeNull();
    expect(closesAt(at(1, 'closed', { questionOpenedAt: 1000, questionTimeSec: 20 }))).toBeNull();
  });

  it('turns the deadline into local time with the clock offset seen on question openings', () => {
    resetClockOffset();
    const open = at(1, 'open', { questionOpenedAt: 100_000, questionTimeSec: 20 });
    expect(closesAtLocal(open)).toBe(120_000);
    // This browser's clock runs 5 s ahead: the opening arrives at local 105,200 (200 ms delay).
    noteServerTime(100_000, 105_200);
    expect(closesAtLocal(open)).toBe(125_200);
    // A later, tighter sample wins; a looser one (more delay) doesn't.
    noteServerTime(200_000, 205_050);
    noteServerTime(300_000, 306_000);
    expect(closesAtLocal(open)).toBe(125_050);
    // Hours off is a stale timestamp, not a clock.
    noteServerTime(0, 10 * 3_600_000);
    expect(closesAtLocal(open)).toBe(125_050);
    resetClockOffset();
  });

  it('shows results to students as the settings say', () => {
    expect(resultsVisible(at(1, 'revealed'))).toBe(true);
    expect(resultsVisible(at(1, 'closed'))).toBe(false);
    expect(resultsVisible(at(1, 'revealed', { settings: { ...session().settings, resultsMode: 'end' } }))).toBe(false);
    expect(resultsVisible(at(2, 'final', { settings: { ...session().settings, resultsMode: 'end' } }))).toBe(true);
  });

  it('stops announcing sessions after 12 hours', () => {
    const notice = { batchId: 'b', sessionId: 's', contentKey: 'quiz:x', title: 'X' };
    const now = 13 * 3_600_000;
    expect(freshNotices([{ ...notice, createdAt: now - 60_000 }, { ...notice, createdAt: 0 }], now)).toHaveLength(1);
  });
});
