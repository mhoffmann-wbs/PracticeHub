import type { Team } from './teams.ts';

// The team race (docs/plan/30-team-race.md): after each question every team moves by the share
// of its members who answered right (so uneven teams are fair), plus a small boost for fast right
// answers with speed points. On a track the first team over the line wins; in a tug of war (two
// teams) the knot moves by the difference. Pure.

export const RACE_LOOKS = ['track', 'tug'] as const;
export type RaceLook = (typeof RACE_LOOKS)[number];

/** At most this much extra per question for a team whose right answers all came at once. */
export const SPEED_BOOST = 0.2;

export interface RaceState {
  look: RaceLook;
  /** Track: the finish line (a team right on every question reaches it at the end). Tug: how far the knot must move to win. */
  length: number;
  /** Team id → distance covered (the sum of its gains). */
  positions: Record<string, number>;
  /** Question id → team id → that question's gain. */
  gains: Record<string, Record<string, number>>;
  /** The team that won before the last question, if any. */
  winner: string | null;
}

/** A new race: on a track as long as the scorable questions; in a tug of war a third of that (at least 2). */
export function startRace(look: RaceLook, scorable: number): RaceState {
  const length = look === 'tug' ? Math.max(2, Math.ceil(scorable / 3)) : Math.max(1, scorable);
  return { look, length, positions: {}, gains: {}, winner: null };
}

export interface MemberResult {
  correct: boolean;
  /** 0 (answered at the deadline) to 1 (answered at once). */
  speed: number;
}

/** A team's gain for one question: the share of its members who were right, plus the speed boost. */
export function teamGain(results: readonly MemberResult[], members: number, speedPoints: boolean): number {
  if (!members) return 0;
  const right = results.filter((r) => r.correct);
  const share = right.length / members;
  const speed = right.length ? right.reduce((sum, r) => sum + Math.min(1, Math.max(0, r.speed)), 0) / right.length : 0;
  return share + (speedPoints ? SPEED_BOOST * speed * share : 0);
}

/** How far the knot is towards each side: positive towards the first team. */
export const ropeOf = (race: RaceState, teams: readonly Team[]) => (race.positions[teams[0]?.id ?? ''] ?? 0) - (race.positions[teams[1]?.id ?? ''] ?? 0);

/** The race after a question; a team that crossed the line (or pulled the knot over) wins. */
export function raceStep(race: RaceState, questionId: string, gains: Readonly<Record<string, number>>, teams: readonly Team[]): RaceState {
  // Applied already (a second host window, a reload at the results): the teams don't move twice.
  if (race.gains[questionId]) return race;
  const positions = { ...race.positions };
  for (const t of teams) positions[t.id] = (positions[t.id] ?? 0) + (gains[t.id] ?? 0);
  const next = { ...race, positions, gains: { ...race.gains, [questionId]: { ...gains } } };
  if (race.winner) return next;
  if (race.look === 'tug') {
    const rope = ropeOf(next, teams);
    return Math.abs(rope) >= race.length ? { ...next, winner: (rope > 0 ? teams[0] : teams[1])?.id ?? null } : next;
  }
  const over = teams.filter((t) => (positions[t.id] ?? 0) >= race.length).sort((a, b) => positions[b.id]! - positions[a.id]!);
  return over.length ? { ...next, winner: over[0]!.id } : next;
}

/** Team points for ranking and history: distance × 100, the winner first even in a tug of war. */
export function raceScores(race: RaceState, teams: readonly Team[]): Record<string, number> {
  const scores = Object.fromEntries(teams.map((t) => [t.id, Math.round((race.positions[t.id] ?? 0) * 100)]));
  if (race.winner) scores[race.winner] = Math.max(...Object.values(scores)) + (Object.values(scores).filter((v) => v === scores[race.winner!]).length > 1 ? 1 : 0);
  return scores;
}
