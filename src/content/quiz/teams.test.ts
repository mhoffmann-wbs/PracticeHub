import { describe, expect, it } from 'vitest';
import { applyQuestion, EMPTY_GAME } from './games';
import type { ItemQuestion } from './model';
import { defaultTeams, majority, placeLatecomers, scoreTeams, shuffleTeams, teamRanks, teamVotes, voteKey, TEAM_POINTS } from './teams';

const single: ItemQuestion = { id: 'q1', type: 'single', title: 'Pick', options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }], poll: false } as ItemQuestion;
const multi: ItemQuestion = { id: 'q2', type: 'multi', title: 'Pick some', options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }, { id: 'c', text: 'C' }], poll: false } as ItemQuestion;
const text: ItemQuestion = { id: 'q3', type: 'text', title: 'Type' } as ItemQuestion;
const teams = defaultTeams(2);

describe('teams', () => {
  it('shuffles players into balanced teams and places latecomers in the smallest', () => {
    const teamOf = shuffleTeams(['a', 'b', 'c', 'd', 'e'], teams, () => 0.5);
    const sizes = Object.values(teamOf).reduce<Record<string, number>>((m, t) => ({ ...m, [t]: (m[t] ?? 0) + 1 }), {});
    expect(Object.values(sizes).sort()).toEqual([2, 3]);
    const smaller = Object.entries(sizes).find(([, n]) => n === 2)![0];
    expect(placeLatecomers(['a', 'b', 'c', 'd', 'e', 'f'], teams, teamOf)).toEqual({ f: smaller });
    expect(placeLatecomers(['x', 'y'], teams, {})).toEqual({ x: 't1', y: 't2' });
  });

  it('counts the same answer the same way: option sets in any order, typed text folded', () => {
    expect(voteKey(multi, ['b', 'a'])).toBe(voteKey(multi, ['a', 'b']));
    expect(voteKey(text, ' Mean ')).toBe(voteKey(text, 'mean'));
    expect(voteKey(single, null)).toBeNull();
  });

  it('a team answers with its majority; a tie or silence is wrong', () => {
    const teamOf = { ada: 't1', bob: 't1', cleo: 't1', dan: 't2', eve: 't2' };
    const responses = [
      { uid: 'ada', answer: 'a' },
      { uid: 'bob', answer: 'a' },
      { uid: 'cleo', answer: 'b' },
      { uid: 'dan', answer: 'a' },
      { uid: 'eve', answer: 'b' },
    ];
    expect(majority(teamVotes(single, responses, ['ada', 'bob', 'cleo']))).toBe('o:a');
    const round = scoreTeams(single, { correct: ['a'] }, responses, teams, teamOf);
    expect(round.t1).toEqual({ vote: 'o:a', correct: true, answered: 3, members: 3, points: TEAM_POINTS });
    expect(round.t2).toEqual({ vote: null, correct: false, answered: 2, members: 2, points: 0 });
    expect(scoreTeams(single, { correct: ['a'] }, [], teams, teamOf).t1?.correct).toBe(false);
  });

  it('adds team rounds to the game and ranks the teams', () => {
    const teamOf = { ada: 't1', dan: 't2' };
    const game = applyQuestion('teams', EMPTY_GAME, single, { correct: ['b'] }, [{ uid: 'ada', answer: 'b' }, { uid: 'dan', answer: 'a' }], teams, teamOf);
    expect(game.scores).toEqual({ t1: TEAM_POINTS, t2: 0 });
    expect(Object.keys(game.rounds)).toEqual(['q1']);
    // Applying the same question again doesn't count it twice.
    expect(applyQuestion('teams', game, single, { correct: ['b'] }, [{ uid: 'ada', answer: 'b' }, { uid: 'dan', answer: 'a' }], teams, teamOf).scores).toEqual({ t1: TEAM_POINTS, t2: 0 });
    expect(applyQuestion('classic', EMPTY_GAME, single, { correct: ['b'] }, [], teams, teamOf)).toBe(EMPTY_GAME);
    expect(teamRanks({ t1: 1000, t2: 1000 }, defaultTeams(3))).toEqual({ t1: 1, t2: 1, t3: 3 });
  });
});
