import { describe, expect, it } from 'vitest';
import { startBoard, type BoardLayout } from '../../content/quiz/board';
import { defaultTeams } from '../../content/quiz/teams';
import type { LiveSession } from '../../data/liveModel';
import type { Move } from '../../data/schemas';
import { applyMoves, boardNextAction } from './boardHost';

const teams = defaultTeams(2);
const layout: BoardLayout = { columns: [{ name: 'SQL', tiles: ['a1', 'a2'] }], values: [100, 200], wager: ['a2'], final: 'f' };
const session = (board: LiveSession['game']['board'], over: Partial<LiveSession> = {}): LiveSession =>
  ({
    id: 's1',
    settings: { resultsMode: 'each', leaderboard: true, speedPoints: false, timePerQuestion: 30, qna: false, reactions: false, game: { mode: 'board' } },
    questionIds: ['a1', 'a2', 'f'],
    phase: 'lobby',
    teams,
    teamOf: { ada: 't1', bob: 't1', cleo: 't2' },
    game: { scores: { t1: 300 }, rounds: {}, board },
    ...over,
  }) as LiveSession;
const move = (uid: string, kind: Move['kind'], round: number, extra: Partial<Move> = {}, at = 1): Move => ({ uid, kind, round, at, ...extra });

describe('board on the host', () => {
  it('"Next" follows the stage, and waits while a team picks', () => {
    const board = startBoard(layout, teams);
    expect(boardNextAction(session({ ...board, stage: 'setup' }))).toEqual({ kind: 'showBoard' });
    expect(boardNextAction(session(board))).toBeUndefined();
    expect(boardNextAction(session({ ...board, stage: 'wager' }))).toEqual({ kind: 'openTile' });
    expect(boardNextAction(session({ ...board, stage: 'question' }, { phase: 'open' }))).toEqual({ kind: 'close' });
    expect(boardNextAction(session({ ...board, stage: 'question' }, { phase: 'closed' }))).toEqual({ kind: 'reveal' });
    expect(boardNextAction(session({ ...board, stage: 'result' }, { phase: 'revealed' }))).toEqual({ kind: 'afterResult' });
    expect(boardNextAction(session({ ...board, stage: 'done' }, { phase: 'revealed' }))).toEqual({ kind: 'final' });
  });

  it("takes the first pick of the team whose turn it is; others' picks and old rounds don't count", () => {
    const board = startBoard(layout, teams);
    const moves = [move('cleo', 'pick', board.round, { tile: 'a1' }, 1), move('bob', 'pick', board.round - 1, { tile: 'a1' }, 2), move('ada', 'pick', board.round, { tile: 'a2' }, 3), move('bob', 'pick', board.round, { tile: 'a1' }, 4)];
    expect(applyMoves(session(board), moves)).toMatchObject({ stage: 'wager', tile: { q: 'a2', team: 't1' } });
  });

  it("takes each betting team's latest bet within the limits, and a steal claim", () => {
    const wager = { ...startBoard(layout, teams), stage: 'wager' as const, tile: { q: 'a2', team: 't1', value: 200, wager: true } };
    expect(applyMoves(session(wager), [move('ada', 'bet', wager.round, { amount: 50 }, 1), move('bob', 'bet', wager.round, { amount: 99999 }, 2)])?.bets).toEqual({ t1: 300 });
    const final = { ...wager, stage: 'finalWager' as const, tile: null };
    expect(applyMoves(session(final), [move('cleo', 'bet', final.round, { amount: 500 })])?.bets).toEqual({ t2: 0 });
    const steal = { ...wager, stage: 'steal' as const, stealTeam: 't2' };
    expect(applyMoves(session(steal), [move('ada', 'steal', steal.round)])).toBeUndefined();
    expect(applyMoves(session(steal), [move('cleo', 'steal', steal.round)])?.stealClaimed).toBe(true);
  });
});
