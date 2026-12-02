import { scoreTeams, type Team, type TeamRound } from './teams.ts';
import type { Answer, ItemQuestion, KeyEntry } from './model.ts';

// Game modes for live sessions (docs/plan/27-game-foundation.md and the following steps). Each
// mode says whether it uses teams and how a question's answers change the game; the host's
// browser applies it when it leaves a question. Pure.

export const GAME_MODES = ['classic', 'teams'] as const;
export type GameMode = (typeof GAME_MODES)[number];

export interface GameModeDef {
  id: GameMode;
  teams: boolean;
}

export const GAME_MODE_DEFS: Record<GameMode, GameModeDef> = {
  classic: { id: 'classic', teams: false },
  teams: { id: 'teams', teams: true },
};

export const usesTeams = (mode: GameMode | undefined) => !!mode && GAME_MODE_DEFS[mode].teams;

/** What the projector and phones show beyond the current question; written by the host. */
export interface GameState {
  /** Team id → points. */
  scores: Record<string, number>;
  /** Question id → team id → that team's round. */
  rounds: Record<string, Record<string, TeamRound>>;
}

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
  for (const team of teams) scores[team.id] = (scores[team.id] ?? 0) + (round[team.id]?.points ?? 0);
  return { scores, rounds: { ...game.rounds, [q.id]: round } };
}
