import { isScorable, type ItemQuestion } from './model.ts';
import type { Team } from './teams.ts';

// The quiz board (docs/plan/28-quiz-board.md): columns of topics, rows of point values, teams
// taking turns. The board is part of the session's game state; the host's browser moves it on
// with these functions. Pure.

export const MIN_COLUMNS = 2;
export const MAX_COLUMNS = 6;
export const MIN_ROWS = 2;
export const MAX_ROWS = 5;
export const MAX_WAGER_TILES = 2;
/** The lowest bet on a wager tile. */
export const MIN_WAGER = 100;
/** How long the next team may claim a steal. */
export const STEAL_SECONDS = 10;

export interface BoardColumn {
  name: string;
  /** Question id per row, or null for an empty tile. */
  tiles: (string | null)[];
}

export interface BoardLayout {
  columns: BoardColumn[];
  /** Points per row. */
  values: number[];
  /** Question ids of the hidden wager tiles. */
  wager: string[];
  /** The final question everyone bets on, if any. */
  final: string | null;
}

export type BoardStage = 'setup' | 'pick' | 'wager' | 'question' | 'result' | 'steal' | 'finalWager' | 'final' | 'done';

export interface TakenTile {
  team: string;
  correct: boolean;
  /** Points won (positive) or lost (negative). */
  points: number;
  steal?: { team: string; correct: boolean; points: number };
}

export interface BoardState extends BoardLayout {
  stage: BoardStage;
  /** Counts every change of stage; students' moves name the round they belong to. */
  round: number;
  /** The team whose turn it is to pick. */
  turn: string | null;
  /** The tile being played. */
  tile: { q: string; team: string; value: number; wager: boolean } | null;
  /** Bets: on a wager tile the picking team's, before the final every team's. */
  bets: Record<string, number>;
  /** The team that may steal the current tile, and whether it claimed it. */
  stealTeam: string | null;
  stealClaimed: boolean;
  /** Question id → how it went. */
  taken: Record<string, TakenTile>;
  /** The last score change, to undo it: the scores before, and the tile (and whether it was its steal). */
  undo: { scores: Record<string, number>; q: string | null; steal: boolean } | null;
}

export const rowValues = (rows: number) => Array.from({ length: rows }, (_, i) => (i + 1) * 100);

/** Questions that can go on a board: scorable ones (no info slides, polls, word clouds or scales). */
export const boardQuestions = (questions: readonly ItemQuestion[]) => questions.filter((q) => isScorable(q));

/**
 * A first layout: columns from the questions' topics (largest topics first; questions of other
 * topics fill the rest), rows from easy to hard by the share of right answers in earlier attempts
 * (`rates`, question id → 0..1; unknown counts as 0.5). One question left over is the final.
 */
export function autoLayout(
  questions: readonly ItemQuestion[],
  quizTopics: readonly string[],
  rates: Readonly<Record<string, number>>,
  columns: number,
  rows: number,
  topicName: (id: string) => string,
): BoardLayout {
  const rate = (q: ItemQuestion) => rates[q.id] ?? 0.5;
  const pool = boardQuestions(questions);
  const topicOf = (q: ItemQuestion) => q.topics?.[0] ?? quizTopics[0] ?? '';
  const groups = new Map<string, ItemQuestion[]>();
  for (const q of pool) groups.set(topicOf(q), [...(groups.get(topicOf(q)) ?? []), q]);
  const topics = [...groups.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, columns);
  const used = new Set<string>();
  const cols: { name: string; questions: ItemQuestion[] }[] = topics.map(([topic, qs]) => {
    const chosen = [...qs].sort((a, b) => rate(b) - rate(a)).slice(0, rows);
    chosen.forEach((q) => used.add(q.id));
    return { name: topic ? topicName(topic) : '', questions: chosen };
  });
  while (cols.length < columns) cols.push({ name: '', questions: [] });
  // Fill short columns with the remaining questions, easiest first.
  const rest = pool.filter((q) => !used.has(q.id)).sort((a, b) => rate(b) - rate(a));
  for (const col of cols) {
    while (col.questions.length < rows && rest.length) {
      const q = rest.shift()!;
      used.add(q.id);
      col.questions.push(q);
    }
    col.questions.sort((a, b) => rate(b) - rate(a));
  }
  const final = pool.filter((q) => !used.has(q.id)).sort((a, b) => rate(a) - rate(b))[0]?.id ?? null;
  return {
    columns: cols.map((c, i) => ({ name: c.name || `${i + 1}`, tiles: Array.from({ length: rows }, (_, r) => c.questions[r]?.id ?? null) })),
    values: rowValues(rows),
    wager: [],
    final,
  };
}

/** Where a question sits on the board, with its value. */
export function tileOf(layout: BoardLayout, q: string): { col: number; row: number; value: number } | undefined {
  for (const [col, c] of layout.columns.entries()) {
    const row = c.tiles.indexOf(q);
    if (row >= 0) return { col, row, value: layout.values[row] ?? 0 };
  }
  return undefined;
}

export const freeTiles = (b: BoardState) => b.columns.flatMap((c) => c.tiles).filter((q): q is string => q !== null && !(q in b.taken));

/** A board ready to play from a layout: the first team picks. */
export function startBoard(layout: BoardLayout, teams: readonly Team[], round = 0): BoardState {
  return { ...layout, stage: 'pick', round: round + 1, turn: teams[0]?.id ?? null, tile: null, bets: {}, stealTeam: null, stealClaimed: false, taken: {}, undo: null };
}

/** A layout being set up (before the game starts). */
export const setupBoard = (layout: BoardLayout): BoardState => ({ ...startBoard(layout, []), stage: 'setup', round: 0 });

const nextTeam = (teams: readonly Team[], id: string | null) => {
  const i = teams.findIndex((t) => t.id === id);
  return teams[(i + 1) % teams.length]?.id ?? null;
};

/** The picking team chose a tile: a wager tile asks for a bet first, others open. */
export function pick(b: BoardState, q: string, team: string): BoardState | undefined {
  const tile = tileOf(b, q);
  if (b.stage !== 'pick' || !tile || q in b.taken || team !== b.turn) return undefined;
  const wager = b.wager.includes(q);
  return { ...b, stage: wager ? 'wager' : 'question', round: b.round + 1, tile: { q, team, value: tile.value, wager }, bets: {} };
}

/** The highest bet a team may make: on a wager tile its score, or the board's top value if that's more; before the final its score. */
export function maxBet(b: BoardState, score: number, final: boolean): number {
  if (final) return Math.max(0, score);
  return Math.max(score, Math.max(...b.values, MIN_WAGER));
}

export const clampBet = (amount: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(amount)));

/** The question of the tile (or the final) opens. */
export const openTile = (b: BoardState): BoardState => ({ ...b, stage: b.stage === 'finalWager' ? 'final' : 'question', round: b.round + 1 });

/**
 * The tile's question was revealed: the picking team wins or loses its value (or its bet); if
 * wrong, the next team may steal.
 */
export function resolveTile(b: BoardState, scores: Readonly<Record<string, number>>, correct: (team: string) => boolean, teams: readonly Team[]): { board: BoardState; scores: Record<string, number> } {
  if (!b.tile) return { board: b, scores: { ...scores } };
  const { q, team, value, wager } = b.tile;
  const stake = wager ? (b.bets[team] ?? MIN_WAGER) : value;
  const right = correct(team);
  const points = right ? stake : -stake;
  const stealTeam = !right && teams.length > 1 ? nextTeam(teams, team) : null;
  return {
    board: { ...b, stage: 'result', round: b.round + 1, taken: { ...b.taken, [q]: { team, correct: right, points } }, stealTeam, stealClaimed: false, undo: { scores: { ...scores }, q, steal: false } },
    scores: { ...scores, [team]: (scores[team] ?? 0) + points },
  };
}

/** After the result: the steal, if a team may steal, or the next turn. */
export function afterResult(b: BoardState, teams: readonly Team[]): BoardState {
  if (b.stealTeam) return { ...b, stage: 'steal', round: b.round + 1 };
  return nextTurn(b, teams);
}

/** The stealing team (if it claimed the steal) wins or loses half the tile's points with its majority. */
export function resolveSteal(b: BoardState, scores: Readonly<Record<string, number>>, correct: (team: string) => boolean, teams: readonly Team[]): { board: BoardState; scores: Record<string, number> } {
  const next = { ...scores };
  let taken = b.taken;
  if (b.tile && b.stealTeam && b.stealClaimed) {
    const half = Math.round(b.tile.value / 2);
    const right = correct(b.stealTeam);
    const points = right ? half : -half;
    next[b.stealTeam] = (next[b.stealTeam] ?? 0) + points;
    taken = { ...taken, [b.tile.q]: { ...taken[b.tile.q]!, steal: { team: b.stealTeam, correct: right, points } } };
  }
  const undoSteal = b.tile && b.stealClaimed ? { scores: { ...scores }, q: b.tile.q, steal: true } : b.undo;
  return { board: nextTurn({ ...b, taken, undo: undoSteal }, teams), scores: next };
}

/** The next team picks; when the board is empty, the final bets (or the end). */
export function nextTurn(b: BoardState, teams: readonly Team[]): BoardState {
  const base = { ...b, round: b.round + 1, tile: null, bets: {}, stealTeam: null, stealClaimed: false };
  if (!freeTiles(b).length) return { ...base, stage: b.final ? 'finalWager' : 'done', turn: null };
  return { ...base, stage: 'pick', turn: nextTeam(teams, b.tile?.team ?? b.turn) };
}

/** The host skips the picking team's turn. */
export const skipTurn = (b: BoardState, teams: readonly Team[]): BoardState => ({ ...b, round: b.round + 1, turn: nextTeam(teams, b.turn) });

/** Ends the board early: the final question if there is one. */
export const endBoard = (b: BoardState): BoardState => ({ ...b, stage: b.final ? 'finalWager' : 'done', round: b.round + 1, turn: null, tile: null, bets: {}, stealTeam: null });

/** The final question was revealed: every team wins or loses its bet. */
export function resolveFinal(b: BoardState, scores: Readonly<Record<string, number>>, correct: (team: string) => boolean, teams: readonly Team[]): { board: BoardState; scores: Record<string, number> } {
  const next = { ...scores };
  for (const t of teams) {
    const bet = b.bets[t.id] ?? 0;
    next[t.id] = (next[t.id] ?? 0) + (correct(t.id) ? bet : -bet);
  }
  return { board: { ...b, stage: 'done', round: b.round + 1, undo: { scores: { ...scores }, q: null, steal: false } }, scores: next };
}

/** Undoes the last score change: a steal is taken back, a tile is free again, the final's bets count for nothing. */
export function undo(b: BoardState): { board: BoardState; scores: Record<string, number> } | undefined {
  if (!b.undo) return undefined;
  const { scores, q, steal } = b.undo;
  const taken = { ...b.taken };
  if (q && steal && taken[q]) {
    const { steal: _gone, ...rest } = taken[q];
    taken[q] = rest;
  } else if (q) delete taken[q];
  return { board: { ...b, taken, undo: null, round: b.round + 1 }, scores: { ...scores } };
}

/** The question a stage plays: the tile's, or the final's. */
export const boardQuestion = (b: BoardState) => (b.stage === 'final' || b.stage === 'finalWager' ? b.final : (b.tile?.q ?? null));
