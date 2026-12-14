import {
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  disableNetwork,
  doc,
  enableNetwork,
  getDoc,
  getDocs,
  getDocsFromServer,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentSnapshot,
} from 'firebase/firestore';
import { useEffect } from 'react';
import { z } from 'zod';
import type { GameState } from '../content/quiz/games';
import type { Answer, KeyEntry } from '../content/quiz/model';
import type { Team, TeamVotes } from '../content/quiz/teams';
import type { LeaderboardEntry } from '../content/quiz/live';
import type { QuestionStats } from '../content/quiz/results';
import type { NewAttempt } from './attempts';
import { AppError, guarded } from './errors';
import { firebase } from './firebase';
import { useLive, type Live } from './live';
import { noteServerTime, type LiveSession, type LiveSettings } from './liveModel';
import {
  liveResponseSchema,
  liveResultSchema,
  cardSchema,
  liveScoreSchema,
  moveSchema,
  parseLiveSession,
  participantSchema,
  qnaSchema,
  reactionSchema,
  teamDocSchema,
  teamVotesSchema,
  type LiveResponseDoc,
  type LiveResult,
  type LiveScore,
  type Move,
  type Participant,
  type QnaQuestion,
} from './schemas';
import { currentSession } from './session';

// Live quizzes (liveSessions/{id} and its subcollections); see firestore.rules and
// docs/architecture.md. The host's browser drives the session and does all the scoring.

function myUid() {
  const session = currentSession();
  if (session.status !== 'signedIn') throw new AppError('unknown');
  return session.user.uid;
}

const sessionRef = (id: string) => doc(firebase().db, 'liveSessions', id);
const sub = (id: string, name: string) => collection(firebase().db, 'liveSessions', id, name);
const pointerRef = (batchId: string) => doc(firebase().db, 'batches', batchId, 'live', 'current');
/** The host sees its own server timestamps at once, as the local estimate. */
const data = (snap: DocumentSnapshot) => snap.data({ serverTimestamps: 'estimate' });

// ---- Host ----

export interface StartInput {
  contentKey: string;
  title: string;
  batchIds: string[];
  questionIds: string[];
  settings: LiveSettings;
  /** Anyone with the link may join (step 39); voice, video and chat then start closed. */
  public?: boolean;
}

/** A random secret for the session's peer-to-peer room (128 bits, hex). */
function roomSecret(): string {
  return [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Creates the session in the lobby and invites the batches; returns its id. */
export const startLiveSession = (input: StartInput) =>
  guarded(async () => {
    const { db } = firebase();
    const ref = doc(collection(db, 'liveSessions'));
    const batch = writeBatch(db);
    const { public: isPublic, ...rest } = input;
    batch.set(ref, {
      ...rest,
      ...(isPublic ? { public: true, avOff: true, removed: [] } : {}),
      hostUid: myUid(),
      createdAt: serverTimestamp(),
      phase: 'lobby',
      questionIndex: -1,
      questionId: null,
      questionOpenedAt: null,
      questionTimeSec: null,
      endedAt: null,
      avSecret: roomSecret(),
      avHosts: [],
      teams: [],
      teamOf: {},
      game: { scores: {}, rounds: {} },
    });
    for (const batchId of input.batchIds) batch.set(pointerRef(batchId), { sessionId: ref.id, contentKey: input.contentKey, title: input.title, createdAt: serverTimestamp() });
    await batch.commit();
    return ref.id;
  });

/** Opens a question; `timeSec` is null for info slides (no answers, no timer). */
export const openQuestion = (s: LiveSession, index: number, timeSec: number | null) =>
  guarded(() =>
    updateDoc(sessionRef(s.id), { phase: 'open', questionIndex: index, questionId: s.questionIds[index], questionOpenedAt: serverTimestamp(), questionTimeSec: timeSec }),
  );

/**
 * Closes the open question; a no-op once the session has moved on (e.g. from another host
 * window). True when this call closed it, so only one window goes on to score it.
 */
export const closeQuestion = (s: LiveSession) =>
  guarded(() =>
    runTransaction(firebase().db, async (tx) => {
      const current = await tx.get(sessionRef(s.id));
      if (current.data()?.phase !== 'open' || current.data()?.questionId !== s.questionId) return false;
      tx.update(sessionRef(s.id), { phase: 'closed' });
      return true;
    }),
  );

/**
 * Sets the teams and who is in which, and each team's room secret and members (the secret of a
 * team that already has one stays, so its room doesn't change).
 */
export const setTeams = (s: LiveSession, teams: readonly Team[], teamOf: Readonly<Record<string, string>>, secrets: Readonly<Record<string, string>>) =>
  guarded(async () => {
    const batch = writeBatch(firebase().db);
    batch.update(sessionRef(s.id), { teams, teamOf });
    for (const team of teams) {
      const members = Object.keys(teamOf).filter((uid) => teamOf[uid] === team.id);
      batch.set(doc(sub(s.id, 'teams'), team.id), { secret: secrets[team.id] ?? roomSecret(), members });
    }
    await batch.commit();
  });

/** The host: how each team votes on the open question (counts only), for the team's members. */
export const writeTeamVotes = (s: LiveSession, questionId: string, votes: Readonly<Record<string, TeamVotes>>) =>
  guarded(async () => {
    const batch = writeBatch(firebase().db);
    for (const [teamId, v] of Object.entries(votes)) batch.set(doc(sub(s.id, 'teamVotes'), teamId), { questionId, ...v, updatedAt: serverTimestamp() });
    await batch.commit();
  });

/**
 * Changes the game state (and, given `open`, opens a question with it), unless the board has
 * moved on since `round` (another host window was faster): one transaction, so a student's move
 * is applied once.
 */
export const setGame = (s: LiveSession, game: GameState, round?: number, open?: { index: number; timeSec: number | null }) =>
  guarded(() =>
    runTransaction(firebase().db, async (tx) => {
      const current = parseLiveSession(s.id, data(await tx.get(sessionRef(s.id))));
      if (!current || (round !== undefined && current.game.board?.round !== round)) return false;
      tx.update(sessionRef(s.id), {
        game,
        ...(open
          ? { phase: 'open', questionIndex: open.index, questionId: s.questionIds[open.index], questionOpenedAt: serverTimestamp(), questionTimeSec: open.timeSec }
          : {}),
      });
      return true;
    }),
  );

const attemptResultsSchema = z.record(z.string(), z.object({ answered: z.boolean(), correct: z.boolean().optional() }));

/**
 * How often each question of a quiz was answered right in earlier attempts (self-paced, timed
 * and live; the latest 300), question id → share 0..1. For the board's rows (instructors).
 */
export async function loadQuestionRates(contentKey: string): Promise<Record<string, number>> {
  const snap = await getDocs(query(collection(firebase().db, 'attempts'), where('contentKey', '==', contentKey), limit(300)));
  const tally: Record<string, { right: number; all: number }> = {};
  for (const d of snap.docs) {
    const results = attemptResultsSchema.safeParse(d.data().results).data ?? {};
    for (const [q, r] of Object.entries(results)) {
      if (!r.answered || r.correct === undefined) continue;
      const t = (tally[q] ??= { right: 0, all: 0 });
      t.all++;
      if (r.correct) t.right++;
    }
  }
  return Object.fromEntries(Object.entries(tally).map(([q, t]) => [q, t.right / t.all]));
}

/** Bingo cards (made or marked by the host), by uid. */
export const writeCards = (s: LiveSession, cards: Readonly<Record<string, { cells: string[]; marked: number[] }>>) =>
  guarded(async () => {
    const entries = Object.entries(cards);
    for (let i = 0; i < entries.length; i += 450) {
      const batch = writeBatch(firebase().db);
      entries.slice(i, i + 450).forEach(([uid, card]) => batch.set(doc(sub(s.id, 'cards'), uid), card));
      await batch.commit();
    }
  });

/**
 * New bingo cards: only for players who have none yet, in a transaction, so a second host window
 * (presenter view and controls) can't replace a card a student already plays on.
 */
export const addCards = (s: LiveSession, cards: Readonly<Record<string, { cells: string[]; marked: number[] }>>) =>
  guarded(() =>
    runTransaction(firebase().db, async (tx) => {
      const entries = Object.entries(cards).slice(0, 450);
      const refs = entries.map(([uid]) => doc(sub(s.id, 'cards'), uid));
      const existing = await Promise.all(refs.map((ref) => tx.get(ref)));
      entries.forEach(([, card], i) => {
        if (!existing[i]!.exists()) tx.set(refs[i]!, card);
      });
    }),
  );

/** Every bingo card (the host), by uid. */
export function useCards(sessionId: string, enabled: boolean): Live<Record<string, { cells: string[]; marked: number[] }>> {
  return useLive(
    enabled ? (next, fail) => onSnapshot(sub(sessionId, 'cards'), (snap) => next(Object.fromEntries(listOf(cardSchema, snap).map(({ id, ...card }) => [id, card]))), fail) : undefined,
    [sessionId, enabled],
  );
}

/** The student's own bingo card (null until the host has made it). */
export function useMyCard(sessionId: string, uid: string | undefined, enabled: boolean): Live<{ cells: string[]; marked: number[] } | null> {
  return useLive(
    enabled && uid
      ? (next, fail) =>
          onSnapshot(doc(sub(sessionId, 'cards'), uid), (snap) => {
            const parsed = cardSchema.safeParse(snap.data());
            next(parsed.success ? parsed.data : null);
          }, fail)
      : undefined,
    [sessionId, uid, enabled],
  );
}

/** A student's move in a board game: pick a tile, bet, or claim a steal for their team. */
export const sendMove = (sessionId: string, move: { kind: 'pick' | 'bet' | 'steal'; round: number; tile?: string; amount?: number }) =>
  guarded(async () => {
    const uid = myUid();
    await setDoc(doc(sub(sessionId, 'moves'), uid), { uid, ...move, at: serverTimestamp() });
  });

/** Every student's latest move (the host, in board games). */
export function useMoves(sessionId: string, enabled: boolean): Live<Move[]> {
  return useLive<Move[]>(enabled ? (next, fail) => onSnapshot(sub(sessionId, 'moves'), (snap) => next(listOf(moveSchema, snap)), fail) : undefined, [sessionId, enabled]);
}

/** Registers a host browser's Trystero user id, so students trust its controls (mute all). */
export const registerAvHost = (s: LiveSession, userId: string) => guarded(() => updateDoc(sessionRef(s.id), { avHosts: arrayUnion(userId) }));

/** Opens voice, video and chat in a session that started with them closed (public sessions). */
export const openAv = (s: LiveSession) => guarded(() => updateDoc(sessionRef(s.id), { avOff: false }));

/** Removes a participant for good: they can't join again (their answers so far stay). */
export const removeParticipant = (s: LiveSession, uid: string) =>
  guarded(async () => {
    const batch = writeBatch(firebase().db);
    batch.update(sessionRef(s.id), { removed: arrayUnion(uid) });
    batch.delete(doc(sub(s.id, 'participants'), uid));
    await batch.commit();
  });

/** Renames a participant (an unsuitable alias). */
export const renameParticipant = (s: LiveSession, uid: string, displayName: string) =>
  guarded(() => updateDoc(doc(sub(s.id, 'participants'), uid), { displayName: displayName.trim().slice(0, 60) }));

export const extendQuestion = (s: LiveSession, seconds: number) => guarded(() => updateDoc(sessionRef(s.id), { questionTimeSec: increment(seconds) }));

export interface ResultWrite {
  stats: QuestionStats;
  key: KeyEntry | null;
  participants: number;
  leaderboard: LeaderboardEntry[] | null;
}

export interface ScoreWrite {
  points: Record<string, number>;
  correct: Record<string, boolean>;
  total: number;
  rank: number;
}

/** Writes results and scores, then moves the session to `phase` and the game state if given (in the same batch where it fits). */
export const publishLive = (s: LiveSession, results: Record<string, ResultWrite>, scores: Record<string, ScoreWrite>, phase?: 'revealed' | 'final', game?: GameState) =>
  guarded(async () => {
    const { db } = firebase();
    const writes: [ReturnType<typeof doc>, object][] = [
      ...Object.entries(results).map(([qid, r]): [ReturnType<typeof doc>, object] => [doc(sub(s.id, 'results'), qid), { ...r, updatedAt: serverTimestamp() }]),
      ...Object.entries(scores).map(([uid, sc]): [ReturnType<typeof doc>, object] => [doc(sub(s.id, 'scores'), uid), { ...sc, updatedAt: serverTimestamp() }]),
    ];
    // A batch write holds at most 500 operations; the phase change goes with the last one.
    const session = { ...(phase ? { phase } : {}), ...(game ? { game } : {}) };
    const changes = Object.keys(session).length > 0;
    for (let i = 0; i < writes.length || (i === 0 && changes); i += 450) {
      const batch = writeBatch(db);
      writes.slice(i, i + 450).forEach(([ref, value]) => batch.set(ref, value));
      if (changes && i + 450 >= writes.length) batch.update(sessionRef(s.id), session);
      await batch.commit();
    }
  });

export interface LiveAttempt extends Omit<NewAttempt, 'startedAt'> {
  uid: string;
  livePoints: number;
  rank: number;
  /** Confidence bets per question (step 29). */
  bets?: Record<string, number>;
  /** In games: the player's team and how it did. */
  game?: { mode: string; team: string; teamName: string; teamRank: number; teamPoints: number; won: boolean };
}

/**
 * Each participant's history entry (mode `live`). The ids are fixed, so writing again (a second
 * host window) is refused by the rules and does no harm; returns how many were saved.
 */
export const saveLiveAttempts = (s: LiveSession, attempts: readonly LiveAttempt[]) =>
  guarded(async () => {
    const { db } = firebase();
    const startedAt = Timestamp.fromMillis(Math.min(s.createdAt ?? Date.now(), Date.now()));
    const saved = await Promise.allSettled(
      attempts.map((a) => setDoc(doc(db, 'attempts', `live_${s.id}_${a.uid}`), { ...a, mode: 'live', sessionId: s.id, startedAt, submittedAt: serverTimestamp() })),
    );
    return saved.filter((r) => r.status === 'fulfilled').length;
  });

/** Ends the session and withdraws the invitations that still point to it. */
export const endLiveSession = (s: LiveSession) =>
  guarded(async () => {
    const { db } = firebase();
    const batch = writeBatch(db);
    batch.update(sessionRef(s.id), { phase: 'ended', endedAt: serverTimestamp() });
    for (const batchId of s.batchIds) {
      const pointer = await getDoc(pointerRef(batchId));
      if (pointer.data()?.sessionId === s.id) batch.delete(pointerRef(batchId));
    }
    await batch.commit();
  });

/** Subcollections the host can list (team votes are found through the session's teams). */
const LISTED = ['participants', 'responses', 'results', 'scores', 'reactions', 'teams', 'cards', 'moves', 'qna'] as const;

/**
 * Deletes a session with everything in it (the host): ends it first if it still runs, so no
 * invitation points to it. Students' history entries of it stay theirs.
 */
export const deleteLiveSession = (s: LiveSession) =>
  guarded(async () => {
    const { db } = firebase();
    if (s.phase !== 'ended') await endLiveSession(s);
    const refs = [...(await Promise.all(LISTED.map(async (name) => (await getDocs(sub(s.id, name))).docs.map((d) => d.ref)))).flat(), ...s.teams.map((team) => doc(sub(s.id, 'teamVotes'), team.id))];
    for (let i = 0; i < refs.length; i += 450) {
      const batch = writeBatch(db);
      refs.slice(i, i + 450).forEach((ref) => batch.delete(ref));
      await batch.commit();
    }
    await deleteDoc(sessionRef(s.id));
  });

export const moderateQuestion =(sessionId: string, questionId: string, patch: { answered?: boolean; hidden?: boolean }) =>
  guarded(() => updateDoc(doc(sub(sessionId, 'qna'), questionId), patch));

/** The responses to one question, from the server (the host, right after closing it: the rules take no more answers then). */
export async function fetchResponses(sessionId: string, questionId: string): Promise<LiveResponseDoc[]> {
  const snap = await getDocsFromServer(query(sub(sessionId, 'responses'), where('questionId', '==', questionId)));
  return snap.docs.flatMap((d) => {
    const parsed = liveResponseSchema.safeParse(data(d));
    return parsed.success ? [parsed.data] : [];
  });
}

/** Every response of the session (the host, to score everything at the end). */
export async function fetchAllResponses(sessionId: string): Promise<LiveResponseDoc[]> {
  const snap = await getDocs(sub(sessionId, 'responses'));
  return snap.docs.flatMap((d) => {
    const parsed = liveResponseSchema.safeParse(data(d));
    return parsed.success ? [parsed.data] : [];
  });
}

// ---- Students ----

/** `batchId` null: joining a public session from its link, without a batch (step 39). */
export const joinLiveSession = (sessionId: string, batchId: string | null, displayName: string, anonymous: boolean) =>
  guarded(async () => {
    const uid = myUid();
    const session = currentSession();
    // Guests and visitors (step 39) join under their alias, marked (the rules check both).
    const guest = session.status === 'signedIn' ? (session.guest ?? session.visitor) : undefined;
    await setDoc(doc(sub(sessionId, 'participants'), uid), {
      uid,
      displayName: guest ? guest.alias : displayName.slice(0, 60) || 'Student',
      anonymous: guest ? false : anonymous,
      batchId,
      joinedAt: serverTimestamp(),
      ...(guest ? { guest: true } : {}),
    });
  });

/** Locks in an answer (with the confidence bet, when bets are on); the rules refuse it once the question has closed. */
export const sendAnswer = (sessionId: string, questionId: string, answer: Exclude<Answer, null>, bet?: number) =>
  guarded(async () => {
    const uid = myUid();
    await setDoc(doc(sub(sessionId, 'responses'), `${questionId}_${uid}`), { uid, questionId, answer, answeredAt: serverTimestamp(), ...(bet ? { bet } : {}) });
  });

export const sendReaction = (sessionId: string, emoji: string) => guarded(() => setDoc(doc(sub(sessionId, 'reactions'), myUid()), { emoji, at: serverTimestamp() }));

export const askQuestion = (sessionId: string, text: string) =>
  guarded(async () => {
    await addDoc(sub(sessionId, 'qna'), { text: text.trim().slice(0, 300), authorUid: myUid(), createdAt: serverTimestamp(), votes: 0, voters: [], answered: false, hidden: false });
  });

export const upvoteQuestion = (sessionId: string, questionId: string) =>
  guarded(() => updateDoc(doc(sub(sessionId, 'qna'), questionId), { votes: increment(1), voters: arrayUnion(myUid()) }));

// ---- Listeners ----

/** How long a page must have been hidden before coming back opens a fresh connection. */
const RECONNECT_AFTER_HIDDEN_MS = 5_000;

/**
 * Students' live pages: a fresh connection to Firestore when the page comes back after being
 * hidden for a while (a locked phone, another app or tab). A stream that died without an error
 * otherwise leaves the page on an old question until the SDK notices, which can take long (the
 * SDK reconnects by itself when the device comes back online, but not on visibility); listeners
 * resume from where they were, so it costs only what changed.
 */
export function useReconnectOnReturn(): void {
  useEffect(() => {
    let hiddenAt = document.visibilityState === 'hidden' ? Date.now() : null;
    let busy = false;
    const reconnect = () => {
      if (busy) return;
      busy = true;
      const { db } = firebase();
      void disableNetwork(db)
        .catch(() => undefined)
        .then(() => enableNetwork(db))
        .catch(() => undefined)
        .finally(() => {
          busy = false;
        });
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAt ??= Date.now();
        return;
      }
      if (hiddenAt !== null && Date.now() - hiddenAt >= RECONNECT_AFTER_HIDDEN_MS) reconnect();
      hiddenAt = null;
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);
}

export function useLiveSession(id: string, enabled = true, retries = 0): Live<LiveSession | null> {
  return useLive<LiveSession | null>(
    enabled
      ? (next, fail) => {
          // A question opening that this listener sees happen tells how this browser's clock
          // differs from the server's (not the first snapshot: its question may be old).
          let lastOpened: number | null | undefined;
          return onSnapshot(
            sessionRef(id),
            (snap) => {
              const session = snap.exists() ? (parseLiveSession(snap.id, data(snap)) ?? null) : null;
              const opened = session?.questionOpenedAt ?? null;
              if (lastOpened !== undefined && opened !== null && opened !== lastOpened && !snap.metadata.hasPendingWrites && !snap.metadata.fromCache) noteServerTime(opened, Date.now());
              if (!snap.metadata.hasPendingWrites) lastOpened = opened;
              next(session);
            },
            fail,
          );
        }
      : undefined,
    [id, enabled],
    retries,
  );
}

/**
 * The signed-in student's participant document (null before joining). Only once the server has
 * confirmed it: the rules let a participant read the session, and a listener started earlier
 * would be refused.
 */
export function useMyParticipant(sessionId: string, uid: string | undefined): Live<Participant | null> {
  return useLive<Participant | null>(
    uid
      ? (next, fail) =>
          onSnapshot(
            doc(sub(sessionId, 'participants'), uid),
            { includeMetadataChanges: true },
            (snap) => {
              if (snap.metadata.hasPendingWrites) return;
              const parsed = participantSchema.safeParse(snap.data());
              next(parsed.success ? parsed.data : null);
            },
            fail,
          )
      : undefined,
    [sessionId, uid],
  );
}

const listOf = <T,>(schema: { safeParse: (v: unknown) => { success: true; data: T } | { success: false } }, snap: { docs: DocumentSnapshot[] }) =>
  snap.docs.flatMap((d) => {
    const parsed = schema.safeParse(data(d));
    return parsed.success ? [{ ...parsed.data, id: d.id }] : [];
  });

export function useParticipants(sessionId: string): Live<Participant[]> {
  return useLive<Participant[]>((next, fail) => onSnapshot(sub(sessionId, 'participants'), (snap) => next(listOf(participantSchema, snap)), fail), [sessionId]);
}

/** Responses to one question (the host). */
export function useResponses(sessionId: string, questionId: string | null): Live<LiveResponseDoc[]> {
  return useLive<LiveResponseDoc[]>(
    questionId ? (next, fail) => onSnapshot(query(sub(sessionId, 'responses'), where('questionId', '==', questionId)), (snap) => next(listOf(liveResponseSchema, snap)), fail) : undefined,
    [sessionId, questionId],
  );
}

/** The signed-in student's own responses, by question id. */
export function useMyResponses(sessionId: string, uid: string | undefined, retries = 0): Live<Record<string, LiveResponseDoc>> {
  return useLive<Record<string, LiveResponseDoc>>(
    uid
      ? (next, fail) =>
          onSnapshot(query(sub(sessionId, 'responses'), where('uid', '==', uid)), (snap) => next(Object.fromEntries(listOf(liveResponseSchema, snap).map((r) => [r.questionId, r]))), fail)
      : undefined,
    [sessionId, uid],
    retries,
  );
}

/** Every participant's score (the host), by uid. */
export function useScores(sessionId: string): Live<Record<string, LiveScore>> {
  return useLive<Record<string, LiveScore>>((next, fail) => onSnapshot(sub(sessionId, 'scores'), (snap) => next(Object.fromEntries(listOf(liveScoreSchema, snap).map((s) => [s.id, s]))), fail), [sessionId]);
}

export function useMyScore(sessionId: string, uid: string | undefined, retries = 0): Live<LiveScore | null> {
  return useLive<LiveScore | null>(
    uid
      ? (next, fail) =>
          onSnapshot(doc(sub(sessionId, 'scores'), uid), (snap) => {
            const parsed = liveScoreSchema.safeParse(data(snap));
            next(parsed.success ? parsed.data : null);
          }, fail)
      : undefined,
    [sessionId, uid],
    retries,
  );
}

/** Revealed results, by question id. */
export function useLiveResults(sessionId: string, enabled = true, retries = 0): Live<Record<string, LiveResult>> {
  return useLive<Record<string, LiveResult>>(
    enabled ? (next, fail) => onSnapshot(sub(sessionId, 'results'), (snap) => next(Object.fromEntries(listOf(liveResultSchema, snap).map((r) => [r.id, r]))), fail) : undefined,
    [sessionId, enabled],
    retries,
  );
}

export interface Reaction {
  id: string;
  emoji: string;
  at: number | null;
}

/** Calls `onChange` with every student's latest reaction whenever one arrives (the host); returns the unsubscribe. */
export function watchReactions(sessionId: string, onChange: (reactions: Reaction[]) => void): () => void {
  return onSnapshot(sub(sessionId, 'reactions'), (snap) => onChange(listOf(reactionSchema, snap)), () => undefined);
}

/** Q&A questions, most votes first; students get the ones the host hasn't hidden. */
export function useQna(sessionId: string, enabled: boolean, includeHidden: boolean): Live<QnaQuestion[]> {
  return useLive<QnaQuestion[]>(
    enabled
      ? (next, fail) =>
          onSnapshot(
            includeHidden ? sub(sessionId, 'qna') : query(sub(sessionId, 'qna'), where('hidden', '==', false)),
            (snap) => next(listOf(qnaSchema, snap).sort((a, b) => b.votes - a.votes || (a.createdAt ?? 0) - (b.createdAt ?? 0))),
            fail,
          )
      : undefined,
    [sessionId, enabled, includeHidden],
  );
}

/** A team's room secret and members: for its members (and instructors). */
export function useTeamDoc(sessionId: string, teamId: string | undefined): Live<{ secret: string; members: string[] } | null> {
  return useLive<{ secret: string; members: string[] } | null>(
    teamId
      ? (next, fail) =>
          onSnapshot(doc(sub(sessionId, 'teams'), teamId), (snap) => {
            const parsed = teamDocSchema.safeParse(snap.data());
            next(parsed.success ? parsed.data : null);
          }, fail)
      : undefined,
    [sessionId, teamId],
  );
}

/** Every team's room secret (the host), by team id. */
export function useTeamSecrets(sessionId: string, enabled: boolean): Live<Record<string, string>> {
  return useLive<Record<string, string>>(
    enabled ? (next, fail) => onSnapshot(sub(sessionId, 'teams'), (snap) => next(Object.fromEntries(listOf(teamDocSchema, snap).map((t) => [t.id, t.secret]))), fail) : undefined,
    [sessionId, enabled],
  );
}

/** How the student's team votes on the open question. */
export function useTeamVotes(sessionId: string, teamId: string | undefined): Live<{ questionId: string; counts: Record<string, number>; answered: number; members: number } | null> {
  return useLive(
    teamId
      ? (next, fail) =>
          onSnapshot(doc(sub(sessionId, 'teamVotes'), teamId), (snap) => {
            const parsed = teamVotesSchema.safeParse(snap.data());
            next(parsed.success ? parsed.data : null);
          }, fail)
      : undefined,
    [sessionId, teamId],
  );
}

/** Recent sessions (instructors), newest first. */
export function useLiveSessions(): Live<LiveSession[]> {
  return useLive<LiveSession[]>(
    (next, fail) =>
      onSnapshot(
        query(collection(firebase().db, 'liveSessions'), orderBy('createdAt', 'desc'), limit(50)),
        (snap) => next(snap.docs.flatMap((d) => parseLiveSession(d.id, data(d)) ?? [])),
        fail,
      ),
    [],
  );
}
