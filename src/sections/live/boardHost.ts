import { clampBet, maxBet, MIN_WAGER, pick, type BoardState } from '../../content/quiz/board';
import type { GameState } from '../../content/quiz/games';
import type { HostAction, LiveSession } from '../../data/liveModel';
import type { Move } from '../../data/schemas';

// The quiz board on the host's side (docs/plan/28-quiz-board.md): what "Next" does, and how
// students' moves change the board. Plain functions, so they're tested without Firestore.

/** What "Next" does in a board game; undefined while waiting (a team picks) or before the board is set up. */
export function boardNextAction(s: LiveSession): HostAction | undefined {
  const b = s.game.board;
  if (s.phase === 'final') return { kind: 'end' };
  if (s.phase === 'ended' || !b) return undefined;
  switch (b.stage) {
    case 'setup':
      return s.phase === 'lobby' ? { kind: 'showBoard' } : undefined;
    case 'pick':
      return undefined;
    case 'wager':
    case 'finalWager':
      return { kind: 'openTile' };
    case 'question':
    case 'final':
      return s.phase === 'open' ? { kind: 'close' } : s.phase === 'closed' ? { kind: 'reveal' } : undefined;
    case 'result':
      return { kind: 'afterResult' };
    case 'steal':
      return { kind: 'resolveSteal' };
    case 'done':
      return { kind: 'final' };
  }
}

/** A team's members' moves of this round, oldest first. */
const movesOf = (s: LiveSession, b: BoardState, moves: readonly Move[], kind: Move['kind'], team?: string) =>
  moves
    .filter((m) => m.kind === kind && m.round === b.round && (!team || s.teamOf[m.uid] === team) && s.teamOf[m.uid] !== undefined)
    .sort((a, b2) => (a.at ?? 0) - (b2.at ?? 0));

/**
 * The board after students' moves: the first pick of the team whose turn it is, the latest bet
 * of each betting team (within the limits), a steal claimed by the team that may steal. Undefined
 * when nothing changes.
 */
export function applyMoves(s: LiveSession, moves: readonly Move[]): BoardState | undefined {
  const b = s.game.board;
  if (!b) return undefined;
  switch (b.stage) {
    case 'pick': {
      if (!b.turn) return undefined;
      for (const m of movesOf(s, b, moves, 'pick', b.turn)) {
        const next = m.tile ? pick(b, m.tile, b.turn) : undefined;
        if (next) return next;
      }
      return undefined;
    }
    case 'wager':
    case 'finalWager': {
      const final = b.stage === 'finalWager';
      const teams = final ? s.teams.map((t) => t.id) : b.tile ? [b.tile.team] : [];
      const bets = { ...b.bets };
      for (const team of teams) {
        const latest = movesOf(s, b, moves, 'bet', team).at(-1);
        if (latest?.amount === undefined) continue;
        bets[team] = clampBet(latest.amount, final ? 0 : MIN_WAGER, maxBet(b, s.game.scores[team] ?? 0, final));
      }
      return teams.every((t) => bets[t] === b.bets[t]) ? undefined : { ...b, bets };
    }
    case 'steal':
      return !b.stealClaimed && b.stealTeam && movesOf(s, b, moves, 'steal', b.stealTeam).length ? { ...b, stealClaimed: true } : undefined;
    default:
      return undefined;
  }
}

/** The game with a new board (scores unchanged unless given). */
export const withBoard = (game: GameState, board: BoardState, scores?: Record<string, number>): GameState => ({ ...game, board, ...(scores ? { scores } : {}) });
