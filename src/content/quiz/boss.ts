// The boss fight (docs/plan/31-boss-fight.md): the whole class against one monster. Right
// answers hit it (harder when fast), a bad round heals it, a very bad round costs one of the
// class's hearts. Pure.

export const MONSTERS = ['hydra', 'gremlin', 'kraken', 'golem'] as const;
export type Monster = (typeof MONSTERS)[number];

/** Topic families of the monsters; anything else meets the golem. */
const FAMILIES: Record<Exclude<Monster, 'golem'>, readonly string[]> = {
  hydra: ['machine-learning', 'unsupervised-learning', 'clustering', 'scaling', 'dimensionality-reduction', 'generative-ai', 'statistics'],
  gremlin: ['sql', 'python', 'tableau'],
  kraken: ['aws', 'azure', 'cloud', 'linux', 'certification'],
};

/** The monster for a quiz: the family of its first topic that has one. */
export function monsterFor(topics: readonly string[]): Monster {
  for (const topic of topics) {
    for (const [monster, family] of Object.entries(FAMILIES)) if (family.includes(topic)) return monster as Monster;
  }
  return 'golem';
}

/** Damage of one right answer; with speed points up to half more for an instant answer. */
export const HIT = 100;
export const SPEED_BONUS = 0.5;
/** The share of right answers the boss is tuned for: the class wins near the end at about this rate. */
export const TARGET_SHARE = 0.7;
/** A round below this share of right answers heals the boss; below the second it costs a heart. */
export const HEAL_BELOW = 0.5;
export const HEART_BELOW = 1 / 3;
/** At most this share of the boss's hit points comes back in a round. */
export const MAX_HEAL = 0.1;

export interface BossRound {
  damage: number;
  heal: number;
  /** A heart was lost this round. */
  heart: boolean;
  right: number;
  answered: number;
}

export interface BossState {
  monster: Monster;
  hp: number;
  maxHp: number;
  hearts: number;
  maxHearts: number;
  /** Question id → what happened. */
  rounds: Record<string, BossRound>;
  /** Damage per student (uid → points), each sees their own. */
  dealt: Record<string, number>;
  result: 'won' | 'lost' | null;
}

/**
 * A new fight: hit points so that the class, answering `TARGET_SHARE` right on average, beats the
 * boss at about 90 % of the questions; 3 hearts, 5 for long quizzes (12 questions or more).
 */
export function startBoss(monster: Monster, participants: number, scorable: number, speedPoints: boolean): BossState {
  const perHit = HIT * (1 + (speedPoints ? SPEED_BONUS / 2 : 0));
  const maxHp = Math.max(HIT, Math.round((Math.max(1, participants) * Math.max(1, scorable) * TARGET_SHARE * perHit * 0.9) / 10) * 10);
  const maxHearts = scorable >= 12 ? 5 : 3;
  return { monster, hp: maxHp, maxHp, hearts: maxHearts, maxHearts, rounds: {}, dealt: {}, result: null };
}

/** A question's effect: hits from the right answers, then healing and a heart for a bad round. */
export function bossStep(
  boss: BossState,
  questionId: string,
  answers: readonly { uid: string; correct: boolean; speed: number }[],
  speedPoints: boolean,
): BossState {
  // Decided, or this question applied already (a second host window, a reload at the results).
  if (boss.result || boss.rounds[questionId]) return boss;
  const dealt = { ...boss.dealt };
  let damage = 0;
  for (const a of answers) {
    if (!a.correct) continue;
    const hit = Math.round(HIT * (1 + (speedPoints ? SPEED_BONUS * Math.min(1, Math.max(0, a.speed)) : 0)));
    damage += hit;
    dealt[a.uid] = (dealt[a.uid] ?? 0) + hit;
  }
  const right = answers.filter((a) => a.correct).length;
  const share = answers.length ? right / answers.length : 0;
  let hp = Math.max(0, boss.hp - damage);
  let heal = 0;
  if (hp > 0 && share < HEAL_BELOW) {
    heal = Math.min(boss.maxHp - hp, Math.round(boss.maxHp * MAX_HEAL * ((HEAL_BELOW - share) / HEAL_BELOW)));
    hp += heal;
  }
  const heart = hp > 0 && share < HEART_BELOW;
  const hearts = boss.hearts - (heart ? 1 : 0);
  const result = hp === 0 ? 'won' : hearts <= 0 ? 'lost' : null;
  return { ...boss, hp, hearts, dealt, result, rounds: { ...boss.rounds, [questionId]: { damage, heal, heart, right, answered: answers.length } } };
}

/** At the end: a boss still standing has won. */
export const finishBoss = (boss: BossState): BossState => (boss.result ? boss : { ...boss, result: boss.hp === 0 ? 'won' : 'lost' });
