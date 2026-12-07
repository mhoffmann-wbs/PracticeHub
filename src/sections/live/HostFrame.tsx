import { ShieldAlert } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { NotFound } from '../../app/NotFound';
import { RequireInstructor } from '../../app/RequireInstructor';
import { useContentItem, useFreshEntry } from '../../catalog/useCatalog';
import { WithCatalog } from '../../catalog/WithCatalog';
import { afterResult, boardQuestion, endBoard, openTile, pick, resolveFinal, resolveSteal, resolveTile, skipTurn, startBoard, STEAL_SECONDS, undo as undoBoard } from '../../content/quiz/board';
import { finishBoss } from '../../content/quiz/boss';
import { usesTeams, type CardSize, type GameState } from '../../content/quiz/games';
import { isAnswerable, quizItemSchema, type QuizItem, type QuizKey } from '../../content/quiz/model';
import { defaultTeams, placeLatecomers, shuffleTeams } from '../../content/quiz/teams';
import type { Catalog, CatalogEntry } from '../../content/schema';
import { closesAtLocal, nextAction, type HostAction, type LiveSession } from '../../data/liveModel';
import {
  closeQuestion,
  endLiveSession,
  extendQuestion,
  fetchAllResponses,
  fetchResponses,
  openQuestion,
  publishLive,
  saveLiveAttempts,
  setGame,
  setTeams,
  useLiveResults,
  useMoves,
  useLiveSession,
  useParticipants,
  useResponses,
  useScores,
  useCards,
  useTeamSecrets,
  addCards,
  writeCards,
  writeTeamVotes,
} from '../../data/liveSessions';
import type { LiveResponseDoc, LiveResult, LiveScore, Participant } from '../../data/schemas';
import { useSession } from '../../data/session';
import { EmptyState } from '../../ui/EmptyState';
import { MarkdownImages } from '../../ui/Markdown';
import { Skeleton } from '../../ui/Skeleton';
import { quizImages } from '../quizzes/images';
import { useAction } from '../../ui/useAction';
import { groupKeyLoader } from '../quizzes/sources';
import { applyMoves, boardNextAction, withBoard } from './boardHost';
import { bingoPool, markQuestion, newCards, tapsAsAnswers, type Card } from './bingoHost';
import { currentTeamVotes, gameAfterQuestion, liveAttempts, questionOf, scoreCurrentQuestion, timeFor, withPresentTeams } from './hostScoring';
import { QuizMissing } from './parts';

export interface HostContext {
  session: LiveSession;
  item: QuizItem;
  key: QuizKey;
  participants: Participant[];
  /** Responses to the current question. */
  responses: LiveResponseDoc[];
  scores: Record<string, LiveScore>;
  results: Record<string, LiveResult>;
  /** Team id → room secret (team games). */
  teamSecrets: Record<string, string>;
  /** Bingo cards by uid. */
  cards: Record<string, Card>;
}

/** The host's commands on a quiz board (step 28). */
export interface BoardCommands {
  /** Picks a tile for the team whose turn it is. */
  pickFor: (q: string) => void;
  skipTurn: () => void;
  /** Undoes the last score change. */
  undo: () => void;
  /** Ends the board early (then the final question, if there is one). */
  endBoard: () => void;
}

export interface HostActions {
  /** What "Next" does now. */
  next: HostAction | undefined;
  advance: () => void;
  extend: () => void;
  end: () => void;
  pending: boolean;
  error?: string;
  board: BoardCommands;
}

/** Seconds "+ time" adds to the open question. */
export const EXTEND_SEC = 15;

/** Once everyone has answered, the question closes after this long (the last answer shows first). */
const ALL_ANSWERED_MS = 1500;

/** The host's views (presenter, controls): the session, its quiz and answers, and the actions. */
export function HostFrame({ sessionId, children }: { sessionId: string; children: (ctx: HostContext, actions: HostActions) => ReactNode }) {
  return (
    <RequireInstructor>
      <WithCatalog>{(catalog) => <SessionLoader catalog={catalog} sessionId={sessionId} render={children} />}</WithCatalog>
    </RequireInstructor>
  );
}

type Render = (ctx: HostContext, actions: HostActions) => ReactNode;

function SessionLoader({ catalog, sessionId, render }: { catalog: Catalog; sessionId: string; render: Render }) {
  const { t } = useTranslation();
  const session = useSession();
  const live = useLiveSession(sessionId);
  const s = live.status === 'ready' ? live.data : null;
  const found = useFreshEntry(catalog, s?.contentKey);
  if (live.status === 'loading' || found.status === 'checking') return <Skeleton lines={8} height={24} />;
  if (!s) return <NotFound />;
  if (found.status === 'missing') return <QuizMissing />;
  const entry = found.entry;
  if (session.status !== 'signedIn' || session.user.uid !== s.hostUid) {
    return (
      <EmptyState icon={<ShieldAlert size={28} />} title={t('live.hostOnly')} headingLevel={1}>
        <p>
          <Link to={`/live/${s.id}/results`}>{t('live.toResults')}</Link>
        </p>
      </EmptyState>
    );
  }
  return <ItemLoader catalog={catalog} entry={entry} session={s} render={render} />;
}

function ItemLoader({ catalog, entry, session, render }: { catalog: Catalog; entry: CatalogEntry; session: LiveSession; render: Render }) {
  const { t } = useTranslation();
  const item = useContentItem(catalog, entry, quizItemSchema);
  const [key, setKey] = useState<QuizKey | 'error'>();
  useEffect(() => {
    groupKeyLoader(catalog, entry)().then(setKey, () => setKey('error'));
  }, [catalog, entry]);
  const participants = useParticipants(session.id);
  const responses = useResponses(session.id, session.questionId);
  const scores = useScores(session.id);
  const results = useLiveResults(session.id);
  const teams = usesTeams(session.settings.game?.mode);
  const secrets = useTeamSecrets(session.id, teams);
  const bingo = session.settings.game?.mode === 'bingo';
  const cards = useCards(session.id, bingo);

  if ([item.status, participants.status, scores.status, results.status, secrets.status, cards.status].includes('error') || key === 'error') return <p role="alert">{t('live.loadError')}</p>;
  if (item.status !== 'ready' || !key || participants.status !== 'ready' || scores.status !== 'ready' || results.status !== 'ready' || (teams && secrets.status !== 'ready') || (bingo && cards.status !== 'ready'))
    return <Skeleton lines={8} height={24} />;
  const ctx: HostContext = {
    session,
    item: item.item,
    key,
    participants: participants.data,
    // Between questions the listener still holds the previous question's answers for a moment.
    responses: responses.status === 'ready' ? responses.data.filter((r) => r.questionId === session.questionId) : [],
    scores: scores.data,
    results: results.data,
    teamSecrets: secrets.status === 'ready' ? secrets.data : {},
    cards: cards.status === 'ready' ? cards.data : {},
  };
  return (
    <MarkdownImages.Provider value={quizImages(item.item)}>
      <WithActions ctx={ctx} render={render} />
    </MarkdownImages.Provider>
  );
}

/** History entries only for those who joined through a batch: visitors of a public session (step 39) have no history. */
const throughBatches = <T extends { uid: string }>(attempts: T[], participants: readonly Participant[]) =>
  attempts.filter((a) => participants.some((p) => p.uid === a.uid && p.batchId !== null));

function WithActions({ ctx, render }: { ctx: HostContext; render: Render }) {
  const actions = useHostActions(ctx);
  return <>{render(ctx, actions)}</>;
}

function useHostActions(ctx: HostContext): HostActions {
  const { session: s, item, key, participants, responses: taps, scores, teamSecrets, cards } = ctx;
  const bingoGame = s.settings.game?.mode === 'bingo';
  // Bingo: taps are cell texts; scored as the answers they stand for on each student's card.
  const responses = bingoGame ? tapsAsAnswers(item, key, cards, taps) : taps;
  const allAnswers = async () => {
    const all = await fetchAllResponses(s.id);
    return bingoGame ? tapsAsAnswers(item, key, cards, all) : all;
  };
  const teamGame = usesTeams(s.settings.game?.mode);
  const { pending, error, run } = useAction();
  const boardGame = s.settings.game?.mode === 'board';
  const board = s.game.board;
  // A race won (or a boss fight decided) before the last question goes straight to the final results.
  const decided = (!!s.game.race?.winner || !!s.game.boss?.result) && s.phase === 'revealed';
  const next = boardGame ? boardNextAction(s) : decided ? ({ kind: 'final' } as const) : nextAction(s, (id) => questionOf(item, id)?.type === 'info');
  /** Opens the question a board stage plays. */
  const openOf = (q: string | null) => {
    const index = q ? s.questionIds.indexOf(q) : -1;
    return index >= 0 ? { index, timeSec: timeFor(questionOf(item, q), s) } : undefined;
  };
  /** Whether a team's majority got the question right (from the game's rounds). */
  const rightIn = (game: GameState, q: string | null) => (team: string) => !!q && !!game.rounds[q]?.[team]?.correct;

  // A closed question is scored with the answers the server took: the listener's (`taps`) when
  // the host leaves it, or fetched right after this window closed it (`closeAndReveal`).
  const scoreLeaving = (at = s, tapped = taps) =>
    at.phase === 'closed' ? scoreCurrentQuestion(item, key, at, participants, bingoGame ? tapsAsAnswers(item, key, cards, tapped) : tapped, scores) : { results: {}, scores: {} };
  const gameLeaving = (at = s, tapped = taps) => {
    if (at.phase !== 'closed') return undefined;
    // Bingo: the cells right taps mark, and new bingos; the changed cards are written with the results.
    const marked = bingoGame ? markQuestion(item, key, at, cards, tapped) : undefined;
    if (marked) {
      void writeCards(at, marked.cards).catch(() => undefined);
      return { ...at.game, bingo: marked.bingo };
    }
    return gameAfterQuestion(item, key, withPresentTeams(at, participants), bingoGame ? tapsAsAnswers(item, key, cards, tapped) : tapped, participants.length);
  };
  /** Publishes a closed question's results (board: and settles the tile or the final). */
  const reveal = async (at: LiveSession, tapped: LiveResponseDoc[]) => {
    const writes = scoreLeaving(at, tapped);
    let game = gameLeaving(at, tapped);
    if (game && board && (board.stage === 'question' || board.stage === 'final')) {
      const q = boardQuestion(board);
      const settled = (board.stage === 'final' ? resolveFinal : resolveTile)(board, game.scores, rightIn(game, q), s.teams);
      game = withBoard(game, settled.board, settled.scores);
    }
    await publishLive(at, writes.results, writes.scores, 'revealed', game);
  };

  const perform = (action: HostAction) =>
    void run(async () => {
      switch (action.kind) {
        case 'open': {
          // A team game started without teams: everyone who joined is shuffled into two.
          if (teamGame && !s.teams.length) {
            const teams = defaultTeams(2);
            await setTeams(s, teams, shuffleTeams(participants.map((p) => p.uid), teams), teamSecrets);
          }
          const writes = scoreLeaving();
          await publishLive(s, writes.results, writes.scores, undefined, gameLeaving());
          await openQuestion(s, action.index, timeFor(questionOf(item, s.questionIds[action.index] ?? null), s));
          break;
        }
        case 'close': {
          // Closing shows the results at once (when they're shown after each question). Only the
          // window whose close went through scores, with the answers the server took until then.
          const closed = await closeQuestion(s);
          if (!closed || s.settings.resultsMode !== 'each' || !s.questionId) break;
          await reveal({ ...s, phase: 'closed' }, await fetchResponses(s.id, s.questionId));
          break;
        }
        case 'reveal':
          await reveal(s, taps);
          break;
        case 'showBoard': {
          if (!board) break;
          let teams = s.teams;
          if (!teams.length) {
            teams = defaultTeams(2);
            await setTeams(s, teams, shuffleTeams(participants.map((p) => p.uid), teams), teamSecrets);
          }
          await setGame(s, withBoard(s.game, startBoard(board, teams, board.round)), board.round);
          break;
        }
        case 'openTile': {
          if (!board) break;
          const opened = openTile(board);
          await setGame(s, withBoard(s.game, opened), board.round, openOf(boardQuestion(opened)));
          break;
        }
        case 'afterResult':
          if (board) await setGame(s, withBoard(s.game, afterResult(board, s.teams)), board.round);
          break;
        case 'resolveSteal': {
          if (!board) break;
          const settled = resolveSteal(board, s.game.scores, rightIn(s.game, board.tile?.q ?? null), s.teams);
          await setGame(s, withBoard(s.game, settled.board, settled.scores), board.round);
          break;
        }
        case 'final': {
          const writes = scoreLeaving();
          const left = gameLeaving() ?? s.game;
          // A boss still standing at the end has won.
          const game = left.boss ? { ...left, boss: finishBoss(left.boss) } : left;
          await publishLive(s, writes.results, writes.scores, 'final', game);
          const all = await allAnswers();
          await saveLiveAttempts(s, throughBatches(liveAttempts(item, key, s, participants, all, { ...scores, ...writes.scores }, game), participants));
          break;
        }
        case 'end':
          // Again, in case the host reloaded at the final results; existing entries are refused.
          await saveLiveAttempts(s, throughBatches(liveAttempts(item, key, s, participants, await allAnswers(), scores, s.game), participants));
          await endLiveSession(s);
          break;
      }
    });

  // Team games: latecomers join the smallest team (once teams exist), and while a question is
  // open each team sees how its members vote.
  const unplaced = teamGame && s.teams.length && s.phase !== 'ended' ? placeLatecomers(participants.map((p) => p.uid), s.teams, s.teamOf) : {};
  const unplacedKey = Object.keys(unplaced).sort().join(',');
  useEffect(() => {
    if (!unplacedKey) return;
    void setTeams(s, s.teams, { ...s.teamOf, ...unplaced }, teamSecrets).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unplacedKey]);

  const votes = s.phase === 'open' && teamGame ? currentTeamVotes(item, withPresentTeams(s, participants), responses) : {};
  const votesKey = teamGame && s.phase === 'open' && s.questionId ? `${s.questionId}|${JSON.stringify(votes)}` : '';
  const lastVotes = useRef('');
  useEffect(() => {
    if (!votesKey || votesKey === lastVotes.current || !s.questionId) return;
    lastVotes.current = votesKey;
    void writeTeamVotes(s, s.questionId, votes).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [votesKey]);

  // Bingo: every player gets a card (latecomers too).
  const missing = bingoGame && s.phase !== 'ended' ? participants.map((p) => p.uid).filter((uid) => !cards[uid]) : [];
  const missingKey = missing.join(',');
  useEffect(() => {
    if (!missingKey) return;
    const size = (s.settings.game?.size ?? 5) as CardSize;
    void addCards(s, newCards(missing, cards, bingoPool(item, key, s), size)).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [missingKey]);

  // Board: students' moves (picks, bets, steal claims) move it on; a pick opens the tile's
  // question unless it's a wager tile. A claimed steal is settled at once, an unclaimed one after
  // STEAL_SECONDS.
  const moves = useMoves(s.id, boardGame && s.phase !== 'ended');
  const moved = boardGame && moves.status === 'ready' ? applyMoves(s, moves.data) : undefined;
  const movedKey = moved ? JSON.stringify([moved.round, moved.stage, moved.tile?.q, moved.bets, moved.stealClaimed]) : '';
  useEffect(() => {
    if (!moved || !board) return;
    const open = moved.stage === 'question' && board.stage === 'pick' ? openOf(moved.tile?.q ?? null) : undefined;
    void setGame(s, withBoard(s.game, moved), board.round, open).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [movedKey]);
  const stealing = board?.stage === 'steal' ? `${board.round}|${board.stealClaimed}` : '';
  useEffect(() => {
    if (!stealing) return;
    const id = window.setTimeout(() => perform({ kind: 'resolveSteal' }), board?.stealClaimed ? 600 : STEAL_SECONDS * 1000);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stealing]);

  const boardCommands: BoardCommands = {
    pickFor: (q) => {
      const picked = board?.turn ? pick(board, q, board.turn) : undefined;
      if (picked && board) void run(() => setGame(s, withBoard(s.game, picked), board.round, picked.stage === 'question' ? openOf(q) : undefined));
    },
    skipTurn: () => board && void run(() => setGame(s, withBoard(s.game, skipTurn(board, s.teams)), board.round)),
    undo: () => {
      const undone = board ? undoBoard(board) : undefined;
      if (undone && board) void run(() => setGame(s, withBoard(s.game, undone.board, undone.scores), board.round));
    },
    endBoard: () => board && void run(() => setGame(s, withBoard(s.game, endBoard(board)), board.round)),
  };

  // Time's up, or everyone has answered: close the question and show its results (every host
  // window tries; only the first close goes through).
  const latest = useRef(perform);
  useEffect(() => {
    latest.current = perform;
  });
  const deadline = closesAtLocal(s);
  useEffect(() => {
    if (deadline === null) return;
    const id = window.setTimeout(() => latest.current({ kind: 'close' }), Math.max(0, deadline - Date.now()));
    return () => window.clearTimeout(id);
  }, [deadline]);
  const current = questionOf(item, s.questionId);
  const answeredBy = new Set(taps.map((r) => r.uid));
  const allAnswered = s.phase === 'open' && !!current && isAnswerable(current) && participants.length > 0 && participants.every((p) => answeredBy.has(p.uid));
  const allAnsweredKey = allAnswered ? s.questionId : null;
  useEffect(() => {
    if (!allAnsweredKey) return;
    const id = window.setTimeout(() => latest.current({ kind: 'close' }), ALL_ANSWERED_MS);
    return () => window.clearTimeout(id);
  }, [allAnsweredKey]);

  return {
    next,
    advance: () => next && !pending && perform(next),
    extend: () => void (s.phase === 'open' && s.questionTimeSec !== null && run(() => extendQuestion(s, EXTEND_SEC))),
    end: () => !pending && perform({ kind: 'end' }),
    pending,
    error,
    board: boardCommands,
  };
}
