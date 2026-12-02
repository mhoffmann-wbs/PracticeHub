import { isScorable, type Answer, type ItemQuestion, type KeyEntry } from './model.ts';
import { questionStats, type QuestionStats } from './results.ts';
import { scoreQuestion } from './scoring.ts';

// Live quizzes (docs/plan/08-live-quizzes.md): the host's browser scores every question when it
// is revealed, from the stored responses and the key, and keeps the standings.

/** Points for a fully right answer. */
export const LIVE_POINTS = 1000;

/** Typed answers kept per question for the projector (word clouds, text walls). */
export const LIVE_TOP_VALUES = 30;

export interface LiveResponse {
  uid: string;
  answer: Answer;
  /** Server time in ms. */
  answeredAt: number;
  /** Confidence bet (step 29): 1 guessing, 2 fairly sure, 3 certain. */
  bet?: number;
}

export interface LiveTiming {
  /** When the question opened (server time, ms). */
  openedAt: number;
  timeSec: number;
  speedPoints: boolean;
  /** Confidence bets count (step 29). */
  bets?: boolean;
}

export const BETS = [1, 2, 3] as const;

/**
 * Points with a confidence bet: a right answer's points times the bet; a wrong one costs the
 * full points times (bet − 1), so a bet of 1 never costs anything; a partly right answer keeps its
 * points without the bet.
 */
export function betPoints(points: number, correct: boolean, bet: number | undefined): number {
  const b = bet && bet >= 1 && bet <= 3 ? Math.round(bet) : 1;
  if (correct) return points * b;
  return points > 0 ? points : b > 1 ? -LIVE_POINTS * (b - 1) : 0;
}

/** How often answers at each bet were right: bet → { n: answered, c: right }. */
export type Calibration = Record<string, { n: number; c: number }>;

export function calibration(entries: readonly { bet: number; correct: boolean }[]): Calibration {
  const out: Calibration = {};
  for (const { bet, correct } of entries) {
    const level = (out[String(bet)] ??= { n: 0, c: 0 });
    level.n++;
    if (correct) level.c++;
  }
  return out;
}

/**
 * Kahoot-style points: a right answer earns 1000, or with speed points
 * `1000 × (1 − 0.5 × elapsed / time limit)`; partial scoring scales them.
 */
export function livePoints(fraction: number, elapsedMs: number, timing: Pick<LiveTiming, 'timeSec' | 'speedPoints'>): number {
  if (fraction <= 0) return 0;
  const share = Math.min(1, Math.max(0, elapsedMs / (timing.timeSec * 1000)));
  const base = timing.speedPoints ? LIVE_POINTS * (1 - 0.5 * share) : LIVE_POINTS;
  return Math.round(base * Math.min(1, fraction));
}

export interface LiveQuestionResult {
  /** Points per participant who answered (scorable questions only). */
  points: Record<string, number>;
  /** Whether each participant who answered was right (scorable questions only). */
  correct: Record<string, boolean>;
  stats: QuestionStats & { bets?: Calibration };
}

export function scoreLiveQuestion(q: ItemQuestion, key: KeyEntry | undefined, responses: readonly LiveResponse[], timing: LiveTiming): LiveQuestionResult {
  const points: Record<string, number> = {};
  const correct: Record<string, boolean> = {};
  const entries = responses.map((r) => {
    const result = scoreQuestion(q, key, r.answer);
    if (isScorable(q) && key) {
      const fraction = result.maxPoints > 0 ? result.points / result.maxPoints : result.correct ? 1 : 0;
      const earned = livePoints(fraction, r.answeredAt - timing.openedAt, timing);
      points[r.uid] = timing.bets ? betPoints(earned, result.correct ?? false, r.bet) : earned;
      correct[r.uid] = result.correct ?? false;
    }
    return { answer: r.answer, correct: result.correct ?? false };
  });
  const stats = questionStats(q, entries, LIVE_TOP_VALUES);
  if (timing.bets && isScorable(q) && key) {
    return { points, correct, stats: { ...stats, bets: calibration(responses.map((r) => ({ bet: r.bet ?? 1, correct: correct[r.uid] ?? false }))) } };
  }
  return { points, correct, stats };
}

/** Ranks by total points; equal totals share a rank (1, 2, 2, 4). */
export function rankings(totals: Readonly<Record<string, number>>): Record<string, number> {
  const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  const ranks: Record<string, number> = {};
  sorted.forEach(([uid, total], i) => {
    const previous = sorted[i - 1];
    ranks[uid] = previous && previous[1] === total ? ranks[previous[0]]! : i + 1;
  });
  return ranks;
}

export interface LeaderboardEntry {
  name: string;
  points: number;
  rank: number;
  /** A guest (step 17), shown marked. */
  guest?: boolean;
}

/** The top of the standings; students who hide themselves from leaderboards are left out. */
export function leaderboard(
  totals: Readonly<Record<string, number>>,
  players: Readonly<Record<string, { name: string; anonymous: boolean; guest?: boolean }>>,
  size = 10,
): LeaderboardEntry[] {
  const ranks = rankings(totals);
  return Object.entries(totals)
    .filter(([uid]) => players[uid] && !players[uid].anonymous)
    .sort((a, b) => b[1] - a[1] || players[a[0]]!.name.localeCompare(players[b[0]]!.name))
    .slice(0, size)
    .map(([uid, points]) => ({ name: players[uid]!.name, points, rank: ranks[uid]!, ...(players[uid]!.guest ? { guest: true } : {}) }));
}

/** Total points from the points per question. */
export const totalOf = (points: Readonly<Record<string, number>>) => Object.values(points).reduce((sum, p) => sum + p, 0);
