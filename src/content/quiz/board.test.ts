import { describe, expect, it } from 'vitest';
import { afterResult, autoLayout, endBoard, freeTiles, maxBet, nextTurn, openTile, pick, resolveFinal, resolveSteal, resolveTile, startBoard, undo, type BoardLayout, type BoardState } from './board';
import type { ItemQuestion } from './model';
import { defaultTeams } from './teams';

const q = (id: string, topics?: string[], type: 'single' | 'wordcloud' = 'single'): ItemQuestion =>
  (type === 'single' ? { id, type, title: id, options: [], poll: false, topics } : { id, type, title: id, max: 3, topics }) as ItemQuestion;
const teams = defaultTeams(2);

const layout: BoardLayout = {
  columns: [
    { name: 'SQL', tiles: ['a1', 'a2'] },
    { name: 'Python', tiles: ['b1', 'b2'] },
  ],
  values: [100, 200],
  wager: ['b2'],
  final: 'f',
};

describe('quiz board', () => {
  it('fills columns from topics and rows from easy to hard; a leftover becomes the final', () => {
    const questions = [q('s1', ['sql']), q('s2', ['sql']), q('s3', ['sql']), q('p1', ['python']), q('p2', ['python']), q('x1', ['git']), q('w', ['sql'], 'wordcloud')];
    const rates = { s1: 0.2, s2: 0.9, s3: 0.5, p1: 0.3, p2: 0.8, x1: 0.1 };
    const board = autoLayout(questions, [], rates, 2, 2, (id) => id.toUpperCase());
    expect(board.columns).toEqual([
      { name: 'SQL', tiles: ['s2', 's3'] },
      { name: 'PYTHON', tiles: ['p2', 'p1'] },
    ]);
    expect(board.values).toEqual([100, 200]);
    // Word clouds can't be on a board; the hardest leftover is the final.
    expect(board.final).toBe('x1');
    // Not enough topics: other questions fill the columns.
    expect(autoLayout(questions, [], rates, 3, 2, (id) => id).columns[2]?.tiles).toEqual(['s1', 'x1']);
  });

  it('plays a tile: pick, answer, points, a steal for the next team, then its turn', () => {
    let b = startBoard(layout, teams);
    expect(b).toMatchObject({ stage: 'pick', turn: 't1', round: 1 });
    expect(pick(b, 'a1', 't2')).toBeUndefined();
    b = pick(b, 'a2', 't1')!;
    expect(b).toMatchObject({ stage: 'question', tile: { q: 'a2', team: 't1', value: 200, wager: false } });

    // Wrong: t1 loses 200, t2 may steal.
    let r = resolveTile(b, {}, () => false, teams);
    expect(r.scores).toEqual({ t1: -200 });
    expect(r.board).toMatchObject({ stage: 'result', stealTeam: 't2', taken: { a2: { team: 't1', correct: false, points: -200 } } });
    b = afterResult(r.board, teams);
    expect(b.stage).toBe('steal');
    r = resolveSteal({ ...b, stealClaimed: true }, r.scores, (team) => team === 't2', teams);
    expect(r.scores).toEqual({ t1: -200, t2: 100 });
    expect(r.board).toMatchObject({ stage: 'pick', turn: 't2', taken: { a2: { steal: { team: 't2', correct: true, points: 100 } } } });

    // Undo takes the steal back.
    const back = undo(r.board)!;
    expect(back.scores).toEqual({ t1: -200 });
    expect(back.board.taken.a2?.steal).toBeUndefined();
  });

  it('a wager tile plays for the bet; the board ends with everyone betting on the final', () => {
    let b: BoardState = startBoard(layout, teams);
    b = pick(b, 'b2', 't1')!;
    expect(b.stage).toBe('wager');
    expect(maxBet(b, 50, false)).toBe(200);
    expect(maxBet(b, 900, false)).toBe(900);
    b = openTile({ ...b, bets: { t1: 500 } });
    const r = resolveTile(b, { t1: 900 }, () => true, teams);
    expect(r.scores.t1).toBe(1400);
    expect(r.board.stealTeam).toBeNull();

    // The last tiles: then the final.
    let last: BoardState = { ...afterResult(r.board, teams), taken: { a1: r.board.taken.b2!, a2: r.board.taken.b2!, b1: r.board.taken.b2!, b2: r.board.taken.b2! } };
    last = nextTurn(last, teams);
    expect(freeTiles(last)).toEqual([]);
    expect(last.stage).toBe('finalWager');
    expect(maxBet(last, -100, true)).toBe(0);
    const final = resolveFinal(openTile({ ...last, bets: { t1: 400, t2: 0 } }), { t1: 1400, t2: 0 }, (team) => team === 't2', teams);
    expect(final.scores).toEqual({ t1: 1000, t2: 0 });
    expect(final.board.stage).toBe('done');
    expect(endBoard({ ...startBoard(layout, teams), final: null }).stage).toBe('done');
  });
});
