import type { GameMode, GameState } from '../content/quiz/games';
import type { CardSize } from '../content/quiz/bingo';
import type { Monster } from '../content/quiz/boss';
import type { RaceLook } from '../content/quiz/race';
import type { Team } from '../content/quiz/teams';

// Live sessions (liveSessions/{id}) as the app uses them: plain values with times in
// milliseconds, and how the host moves a session on. No Firebase here, so the session and the
// shell can use it.

export type LivePhase = 'lobby' | 'open' | 'closed' | 'revealed' | 'final' | 'ended';

export interface LiveSettings {
  /** Show results after each question, or all at the end. */
  resultsMode: 'each' | 'end';
  leaderboard: boolean;
  speedPoints: boolean;
  /** Seconds per question, unless the question sets its own time. */
  timePerQuestion: number;
  qna: boolean;
  reactions: boolean;
  /** Played as a game (step 27); classic when missing. */
  game?: { mode: GameMode; look?: RaceLook; monster?: Monster; size?: CardSize };
  /** Students bet 1–3 on how sure they are before seeing the options (step 29). */
  bets?: boolean;
}

export interface LiveSession {
  id: string;
  contentKey: string;
  title: string;
  batchIds: string[];
  hostUid: string;
  createdAt: number | null;
  settings: LiveSettings;
  /** The quiz's questions when the session started, in order. */
  questionIds: string[];
  phase: LivePhase;
  /** -1 in the lobby. */
  questionIndex: number;
  questionId: string | null;
  /** Server time the current question opened. */
  questionOpenedAt: number | null;
  /** Null for info slides, which have no answers and no timer. */
  questionTimeSec: number | null;
  endedAt: number | null;
  /** Finds and encrypts the session's peer-to-peer room (voice, video, chat); null in old sessions. */
  avSecret: string | null;
  /** Trystero user ids of the host's browsers, written by the host: peers trust the host's controls only from these. */
  avHosts: string[];
  /** Teams in team games, who is in which (uid → team id), and the game's state; the host writes them. */
  teams: Team[];
  teamOf: Record<string, string>;
  game: GameState;
  /** Anyone with the link may join, without a batch (step 39). */
  public: boolean;
  /** Voice, video and chat are closed (public sessions start so, until the host opens them). */
  avOff: boolean;
  /** Who the host removed; they can't join again. */
  removed: string[];
}

/** "Live now": a session a student's batch is invited to (batches/{b}/live/current). */
export interface LiveNotice {
  batchId: string;
  sessionId: string;
  contentKey: string;
  title: string;
  createdAt: number;
}

/** Sessions left running (host closed the tab) stop being announced after this long. */
export const NOTICE_MAX_AGE_MS = 12 * 3_600_000;

export const freshNotices = (notices: readonly LiveNotice[] | undefined, now: number) => (notices ?? []).filter((n) => now - n.createdAt < NOTICE_MAX_AGE_MS);

export const REACTIONS = ['👍', '👏', '😂', '😮', '🤔', '❤️'] as const;

/** When the open question stops taking answers, in server time (null: no timer). */
export function closesAt(s: LiveSession): number | null {
  return s.phase === 'open' && s.questionOpenedAt !== null && s.questionTimeSec !== null ? s.questionOpenedAt + s.questionTimeSec * 1000 : null;
}

// Server time minus this browser's clock. A server timestamp that has just changed arrives after
// it was set, so `server − arrival` is a lower bound of the offset, accurate to the network delay;
// the largest bound seen is kept. 0 until there is one (the clocks are taken as equal).
let clockOffset: number | undefined;

/** Notes a server timestamp that was set just now (a question opening), seen at local time `arrivedAt`. */
export function noteServerTime(serverMs: number, arrivedAt: number): void {
  const bound = serverMs - arrivedAt;
  // A sample hours off is a stale timestamp, not a clock.
  if (Math.abs(bound) > 3_600_000) return;
  if (clockOffset === undefined || bound > clockOffset) clockOffset = bound;
}

/** A server time on this browser's clock. */
export const toLocalTime = (serverMs: number) => serverMs - (clockOffset ?? 0);

/** closesAt on this browser's clock: what timers and countdowns compare with Date.now(). */
export function closesAtLocal(s: LiveSession): number | null {
  const at = closesAt(s);
  return at === null ? null : toLocalTime(at);
}

/** For tests. */
export function resetClockOffset(): void {
  clockOffset = undefined;
}

/** Whether results of the current question (or all, at the end) are visible to students. */
export function resultsVisible(s: LiveSession): boolean {
  return s.phase === 'final' || s.phase === 'ended' || (s.phase === 'revealed' && s.settings.resultsMode === 'each');
}

export type HostAction =
  | { kind: 'open'; index: number }
  | { kind: 'close' }
  | { kind: 'reveal' }
  | { kind: 'final' }
  | { kind: 'end' }
  // Quiz board (step 28): show the board, open the tile (or final) after the bets, go on after a
  // tile's result, settle a steal.
  | { kind: 'showBoard' }
  | { kind: 'openTile' }
  | { kind: 'afterResult' }
  | { kind: 'resolveSteal' };

/**
 * What "Next" does: open the first question; close an open one (info slides go straight on);
 * reveal its results (or, with results at the end, go on); after the last question, the final
 * results; then end.
 */
export function nextAction(s: LiveSession, isInfo: (questionId: string) => boolean): HostAction | undefined {
  const onward = (): HostAction => (s.questionIndex + 1 < s.questionIds.length ? { kind: 'open', index: s.questionIndex + 1 } : { kind: 'final' });
  switch (s.phase) {
    case 'lobby':
      return { kind: 'open', index: 0 };
    case 'open':
      return s.questionId && isInfo(s.questionId) ? onward() : { kind: 'close' };
    case 'closed':
      return s.settings.resultsMode === 'each' ? { kind: 'reveal' } : onward();
    case 'revealed':
      return onward();
    case 'final':
      return { kind: 'end' };
    case 'ended':
      return undefined;
  }
}
