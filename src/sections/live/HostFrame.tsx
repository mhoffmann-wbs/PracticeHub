import { ShieldAlert } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { NotFound } from '../../app/NotFound';
import { RequireInstructor } from '../../app/RequireInstructor';
import { useContentItem, useFreshEntry } from '../../catalog/useCatalog';
import { WithCatalog } from '../../catalog/WithCatalog';
import { usesTeams } from '../../content/quiz/games';
import { quizItemSchema, type QuizItem, type QuizKey } from '../../content/quiz/model';
import { defaultTeams, placeLatecomers, shuffleTeams } from '../../content/quiz/teams';
import type { Catalog, CatalogEntry } from '../../content/schema';
import { closesAt, nextAction, type HostAction, type LiveSession } from '../../data/liveModel';
import {
  closeQuestion,
  endLiveSession,
  extendQuestion,
  fetchAllResponses,
  openQuestion,
  publishLive,
  saveLiveAttempts,
  setTeams,
  useLiveResults,
  useLiveSession,
  useParticipants,
  useResponses,
  useScores,
  useTeamSecrets,
  writeTeamVotes,
} from '../../data/liveSessions';
import type { LiveResponseDoc, LiveResult, LiveScore, Participant } from '../../data/schemas';
import { useSession } from '../../data/session';
import { EmptyState } from '../../ui/EmptyState';
import { Skeleton } from '../../ui/Skeleton';
import { useAction } from '../../ui/useAction';
import { catalogKeyLoader } from '../quizzes/sources';
import { currentTeamVotes, gameAfterQuestion, liveAttempts, questionOf, scoreCurrentQuestion, timeFor } from './hostScoring';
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
}

export interface HostActions {
  /** What "Next" does now. */
  next: HostAction | undefined;
  advance: () => void;
  close: () => void;
  extend: () => void;
  end: () => void;
  pending: boolean;
  error?: string;
}

/** Seconds "+ time" adds to the open question. */
export const EXTEND_SEC = 15;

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
    catalogKeyLoader(entry.id, catalog.version)().then(setKey, () => setKey('error'));
  }, [entry.id, catalog.version]);
  const participants = useParticipants(session.id);
  const responses = useResponses(session.id, session.questionId);
  const scores = useScores(session.id);
  const results = useLiveResults(session.id);
  const teams = usesTeams(session.settings.game?.mode);
  const secrets = useTeamSecrets(session.id, teams);

  if ([item.status, participants.status, scores.status, results.status, secrets.status].includes('error') || key === 'error') return <p role="alert">{t('live.loadError')}</p>;
  if (item.status !== 'ready' || !key || participants.status !== 'ready' || scores.status !== 'ready' || results.status !== 'ready' || (teams && secrets.status !== 'ready'))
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
  };
  return <WithActions ctx={ctx} render={render} />;
}

function WithActions({ ctx, render }: { ctx: HostContext; render: Render }) {
  const actions = useHostActions(ctx);
  return <>{render(ctx, actions)}</>;
}

function useHostActions(ctx: HostContext): HostActions {
  const { session: s, item, key, participants, responses, scores, teamSecrets } = ctx;
  const teamGame = usesTeams(s.settings.game?.mode);
  const { pending, error, run } = useAction();
  const next = nextAction(s, (id) => questionOf(item, id)?.type === 'info');

  // Answers to a question are scored when the host leaves it (not at the close), so answers the
  // server accepted just before the close have reached this browser by then.
  const scoreLeaving = () => (s.phase === 'closed' ? scoreCurrentQuestion(item, key, s, participants, responses, scores) : { results: {}, scores: {} });
  const gameLeaving = () => (s.phase === 'closed' ? gameAfterQuestion(item, key, s, responses) : undefined);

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
        case 'close':
          await closeQuestion(s);
          break;
        case 'reveal': {
          const writes = scoreLeaving();
          await publishLive(s, writes.results, writes.scores, 'revealed', gameLeaving());
          break;
        }
        case 'final': {
          const writes = scoreLeaving();
          const game = gameLeaving();
          await publishLive(s, writes.results, writes.scores, 'final', game);
          const all = await fetchAllResponses(s.id);
          await saveLiveAttempts(s, liveAttempts(item, key, s, participants, all, { ...scores, ...writes.scores }, game ?? s.game));
          break;
        }
        case 'end':
          // Again, in case the host reloaded at the final results; existing entries are refused.
          await saveLiveAttempts(s, liveAttempts(item, key, s, participants, await fetchAllResponses(s.id), scores, s.game));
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

  const votes = s.phase === 'open' && teamGame ? currentTeamVotes(item, s, responses) : {};
  const votesKey = teamGame && s.phase === 'open' && s.questionId ? `${s.questionId}|${JSON.stringify(votes)}` : '';
  const lastVotes = useRef('');
  useEffect(() => {
    if (!votesKey || votesKey === lastVotes.current || !s.questionId) return;
    lastVotes.current = votesKey;
    void writeTeamVotes(s, s.questionId, votes).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [votesKey]);

  // Time's up: close the question (every host window does it; the second write changes nothing).
  const deadline = closesAt(s);
  const sessionForClose = s;
  useEffect(() => {
    if (deadline === null) return;
    const id = window.setTimeout(() => void closeQuestion(sessionForClose).catch(() => undefined), Math.max(0, deadline - Date.now()));
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deadline, s.id]);

  return {
    next,
    advance: () => next && !pending && perform(next),
    close: () => s.phase === 'open' && !pending && perform({ kind: 'close' }),
    extend: () => void (s.phase === 'open' && s.questionTimeSec !== null && run(() => extendQuestion(s, EXTEND_SEC))),
    end: () => !pending && perform({ kind: 'end' }),
    pending,
    error,
  };
}
