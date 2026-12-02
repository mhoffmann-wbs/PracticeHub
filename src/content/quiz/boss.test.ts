import { describe, expect, it } from 'vitest';
import { bossStep, finishBoss, monsterFor, startBoss, TARGET_SHARE } from './boss';

const answers = (right: number, wrong: number, speed = 0) => [
  ...Array.from({ length: right }, (_, i) => ({ uid: `r${i}`, correct: true, speed })),
  ...Array.from({ length: wrong }, (_, i) => ({ uid: `w${i}`, correct: false, speed })),
];

describe('boss fight', () => {
  it('picks a monster from the topics', () => {
    expect(monsterFor(['clustering', 'sql'])).toBe('hydra');
    expect(monsterFor(['git', 'sql'])).toBe('gremlin');
    expect(monsterFor(['aws'])).toBe('kraken');
    expect(monsterFor([])).toBe('golem');
  });

  it('is tuned so a class at the target share wins near the end, and loses below it', () => {
    const play = (share: number) => {
      let boss = startBoss('golem', 10, 10, false);
      let questions = 0;
      for (let q = 0; q < 10 && !boss.result; q++, questions++) boss = bossStep(boss, `q${q}`, answers(Math.round(10 * share), 10 - Math.round(10 * share)), false);
      return { boss: finishBoss(boss), questions };
    };
    const target = play(TARGET_SHARE);
    expect(target.boss.result).toBe('won');
    expect(target.questions).toBeGreaterThanOrEqual(9);
    expect(play(0.5).boss.result).toBe('lost');
    expect(startBoss('golem', 10, 12, false).maxHearts).toBe(5);
  });

  it('heals on a bad round, costs a heart on a very bad one, and counts each student’s hits', () => {
    let boss = startBoss('hydra', 4, 4, true);
    boss = bossStep(boss, 'q1', [{ uid: 'ada', correct: true, speed: 1 }, ...answers(0, 3)], true);
    expect(boss.rounds.q1).toMatchObject({ damage: 150, heart: true, right: 1, answered: 4 });
    expect(boss.rounds.q1!.heal).toBeGreaterThan(0);
    expect(boss.hearts).toBe(2);
    expect(boss.dealt).toEqual({ ada: 150 });
    // Silence counts as a bad round too.
    expect(bossStep(boss, 'q2', [], true).hearts).toBe(1);
  });
});
