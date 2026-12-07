import type { BoardState } from './board.ts';
import type { BingoState, CardSize } from './bingo.ts';
import type { BossState } from './boss.ts';
import type { RaceState } from './race.ts';
import { scoreTeams, type Team, type TeamRound } from './teams.ts';
import type { Answer, ItemQuestion, KeyEntry } from './model.ts';

// Game modes for live sessions (docs/plan/27-game-foundation.md and the following steps). Each
// mode says whether it uses teams and how a question's answers change the game; the host's
// browser applies it when it leaves a question. Pure.

export const GAME_MODES = ['classic', 'teams', 'board', 'race', 'boss', 'bingo'] as const;
export type GameMode = (typeof GAME_MODES)[number];

export interface GameModeDef {
  id: GameMode;
  teams: boolean;
  /** Team points come from each question's majority (team classic); other modes score in their own state. */
  teamPoints: boolean;
}

export const GAME_MODE_DEFS: Record<GameMode, GameModeDef> = {
  classic: { id: 'classic', teams: false, teamPoints: false },
  teams: { id: 'teams', teams: true, teamPoints: true },
  board: { id: 'board', teams: true, teamPoints: false },
  race: { id: 'race', teams: true, teamPoints: false },
  boss: { id: 'boss', teams: false, teamPoints: false },
  bingo: { id: 'bingo', teams: false, teamPoints: false },
};

export const usesTeams = (mode: GameMode | undefined) => !!mode && GAME_MODE_DEFS[mode].teams;

/** What the projector and phones show beyond the current question; written by the host. */
export interface GameState {
  /** Team id → points. */
  scores: Record<string, number>;
  /** Question id → team id → that team's round. */
  rounds: Record<string, Record<string, TeamRound>>;
  /** The quiz board (step 28). */
  board?: BoardState;
  /** The team race (step 30). */
  race?: RaceState;
  /** The boss fight (step 31). */
  boss?: BossState;
  /** Bingo (step 32): who has a bingo. */
  bingo?: BingoState;
}

export type { CardSize };

export const EMPTY_GAME: GameState = { scores: {}, rounds: {} };

/** The game after the host leaves a question (team modes; others keep it as it is). */
export function applyQuestion(
  mode: GameMode,
  game: GameState,
  q: ItemQuestion,
  key: KeyEntry | undefined,
  responses: readonly { uid: string; answer: Answer }[],
  teams: readonly Team[],
  teamOf: Readonly<Record<string, string>>,
): GameState {
  if (!GAME_MODE_DEFS[mode].teams || q.type === 'info') return game;
  const round = scoreTeams(q, key, responses, teams, teamOf);
  const scores = { ...game.scores };
  // Applied again (a second host window, a reload at the results): the question's earlier points are replaced, not added twice.
  const before = game.rounds[q.id];
  if (GAME_MODE_DEFS[mode].teamPoints) for (const team of teams) scores[team.id] = (scores[team.id] ?? 0) - (before?.[team.id]?.points ?? 0) + (round[team.id]?.points ?? 0);
  return { ...game, scores, rounds: { ...game.rounds, [q.id]: round } };
}
