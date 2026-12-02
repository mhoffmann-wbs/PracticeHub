import { describe, expect, it } from 'vitest';
import { raceScores, raceStep, ropeOf, startRace, teamGain } from './race';
import { defaultTeams } from './teams';

const teams3 = defaultTeams(3);
const teams2 = defaultTeams(2);

describe('team race', () => {
  it('moves a team by the share of its members who were right, with a boost for speed', () => {
    expect(teamGain([{ correct: true, speed: 0 }, { correct: true, speed: 0 }, { correct: false, speed: 1 }], 4, false)).toBe(0.5);
    expect(teamGain([{ correct: true, speed: 1 }], 1, true)).toBeCloseTo(1.2);
    expect(teamGain([], 3, true)).toBe(0);
    expect(teamGain([], 0, true)).toBe(0);
  });

  it('on a track, the first team over the line wins; uneven teams are fair', () => {
    let race = startRace('track', 3);
    expect(race.length).toBe(3);
    race = raceStep(race, 'q1', { t1: 1, t2: 0.5, t3: 1 }, teams3);
    race = raceStep(race, 'q2', { t1: 1, t2: 1, t3: 0.5 }, teams3);
    expect(race.winner).toBeNull();
    race = raceStep(race, 'q3', { t1: 1.1, t2: 1, t3: 1 }, teams3);
    expect(race.winner).toBe('t1');
    expect(race.positions).toEqual({ t1: 3.1, t2: 2.5, t3: 2.5 });
    expect(raceScores(race, teams3)).toEqual({ t1: 310, t2: 250, t3: 250 });
  });

  it('in a tug of war the knot moves by the difference and a side wins early', () => {
    let race = startRace('tug', 6);
    expect(race.length).toBe(2);
    race = raceStep(race, 'q1', { t1: 1, t2: 0 }, teams2);
    expect(ropeOf(race, teams2)).toBe(1);
    race = raceStep(race, 'q2', { t1: 0.5, t2: 1 }, teams2);
    race = raceStep(race, 'q3', { t1: 1, t2: 0 }, teams2);
    race = raceStep(race, 'q4', { t1: 0.5, t2: 0.5 }, teams2);
    expect(race.winner).toBeNull();
    race = raceStep(race, 'q5', { t1: 0.5, t2: 0 }, teams2);
    expect(race.winner).toBe('t1');
    // Later questions don't change the winner.
    expect(raceStep(race, 'q6', { t1: 0, t2: 5 }, teams2).winner).toBe('t1');
  });
});
