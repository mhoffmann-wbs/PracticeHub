import { Timestamp } from 'firebase/firestore';
import { z } from 'zod';
import { GAME_MODES } from '../content/quiz/games';
import { MONSTERS } from '../content/quiz/boss';
import { RACE_LOOKS } from '../content/quiz/race';
import { TEAM_COLORS } from '../content/quiz/teams';
import { keyEntrySchema } from '../content/quiz/model';
import type { Assignment } from './assignmentModel';
import type { LiveSession } from './liveModel';
import { REPORT_CATEGORIES, REPORT_STATUSES, type Report } from './reportModel';

// Firestore documents are `unknown` until parsed here. Field names match firestore.rules.

const timestamp = z.instanceof(Timestamp);
/** Server timestamps are null in local snapshots until the server has set them. */
const pendingTimestamp = timestamp.nullable();

export const profileSchema = z.object({
  displayName: z.string(),
  email: z.string(),
  locale: z.enum(['en', 'de']),
  hideFromLeaderboards: z.boolean(),
  createdAt: pendingTimestamp,
});
export type Profile = z.infer<typeof profileSchema>;

export const batchSchema = z.object({
  name: z.string(),
  course: z.string(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  instructorEmails: z.array(z.string()),
  archived: z.boolean(),
  /** Guests may join with the batch password and an alias (step 17). */
  allowGuests: z.boolean().default(false),
  createdAt: pendingTimestamp,
  createdBy: z.string(),
});
export type Batch = z.infer<typeof batchSchema> & { id: string };

export const memberSchema = z.object({
  uid: z.string(),
  displayName: z.string(),
  code: z.string(),
  joinedAt: pendingTimestamp,
});
/** A member, or (with `guest`) a guest listed like one: displayName is the alias. */
export type Member = z.infer<typeof memberSchema> & { guest?: boolean };

/** batches/{b}/guests/{uid}: a guest (anonymous user) in the batch. */
export const guestSchema = z.object({
  alias: z.string(),
  code: z.string(),
  joinedAt: pendingTimestamp,
});
export type Guest = z.infer<typeof guestSchema> & { uid: string };

export const membershipSchema = z.object({ joinedAt: pendingTimestamp });

export const joinCodeSchema = z.object({
  batchId: z.string(),
  expiresAt: timestamp,
  createdBy: z.string(),
  createdAt: pendingTimestamp,
});
export type JoinCode = z.infer<typeof joinCodeSchema> & { code: string };

const millis = timestamp.transform((t) => t.toMillis());

const assignmentBase = {
  contentKey: z.string(),
  dueAt: millis.nullable(),
  createdBy: z.string(),
};

export const assignmentSchema = z.discriminatedUnion('kind', [
  z.object({ ...assignmentBase, kind: z.literal('share') }),
  z.object({
    ...assignmentBase,
    kind: z.literal('timed'),
    opensAt: millis,
    closesAt: millis,
    durationMin: z.number().int().nullable(),
    releaseResults: z.enum(['immediately', 'afterClose', 'manual']),
    released: z.boolean(),
    singleAttempt: z.boolean(),
  }),
]);

export function parseAssignment(id: string, batchId: string, data: unknown): Assignment | undefined {
  const parsed = assignmentSchema.safeParse(data);
  return parsed.success ? { ...parsed.data, id, batchId } : undefined;
}

const questionStatsSchema = z.object({
  answered: z.number(),
  correct: z.number(),
  /** Single and multiple choice: how often each option was chosen. */
  options: z.record(z.string(), z.number()).optional(),
  /** Typed answers (text, numbers, word clouds, scales): the most frequent ones. */
  values: z.record(z.string(), z.number()).optional(),
});

/** batches/{b}/assignments/{a}/results/summary: what the instructor published to the batch. */
export const publishedResultsSchema = z.object({
  students: z.number(),
  questions: z.record(z.string(), questionStatsSchema),
  updatedAt: pendingTimestamp,
});
export type PublishedResults = z.infer<typeof publishedResultsSchema>;

// ---- Live sessions ----

const liveSettingsSchema = z.object({
  resultsMode: z.enum(['each', 'end']),
  leaderboard: z.boolean(),
  speedPoints: z.boolean(),
  timePerQuestion: z.number().int(),
  qna: z.boolean(),
  reactions: z.boolean(),
  /** Game mode (step 27); missing in sessions started before. */
  game: z
    .object({ mode: z.enum(GAME_MODES), look: z.enum(RACE_LOOKS).optional(), monster: z.enum(MONSTERS).optional(), size: z.union([z.literal(4), z.literal(5)]).optional() })
    .optional(),
  bets: z.boolean().optional(),
});

const teamSchema = z.object({ id: z.string(), name: z.string(), color: z.enum(TEAM_COLORS) });
const teamRoundSchema = z.object({ vote: z.string().nullable(), correct: z.boolean(), answered: z.number(), members: z.number(), points: z.number() });
const takenSchema = z.object({
  team: z.string(),
  correct: z.boolean(),
  points: z.number(),
  steal: z.object({ team: z.string(), correct: z.boolean(), points: z.number() }).optional(),
});
const boardSchema = z.object({
  columns: z.array(z.object({ name: z.string(), tiles: z.array(z.string().nullable()) })),
  values: z.array(z.number()),
  wager: z.array(z.string()),
  final: z.string().nullable(),
  stage: z.enum(['setup', 'pick', 'wager', 'question', 'result', 'steal', 'finalWager', 'final', 'done']),
  round: z.number(),
  turn: z.string().nullable(),
  tile: z.object({ q: z.string(), team: z.string(), value: z.number(), wager: z.boolean() }).nullable(),
  bets: z.record(z.string(), z.number()),
  stealTeam: z.string().nullable(),
  stealClaimed: z.boolean(),
  taken: z.record(z.string(), takenSchema),
  undo: z.object({ scores: z.record(z.string(), z.number()), q: z.string().nullable(), steal: z.boolean() }).nullable(),
});
const gameStateSchema = z.object({
  scores: z.record(z.string(), z.number()).default({}),
  rounds: z.record(z.string(), z.record(z.string(), teamRoundSchema)).default({}),
  board: boardSchema.optional(),
  race: z
    .object({
      look: z.enum(RACE_LOOKS),
      length: z.number(),
      positions: z.record(z.string(), z.number()),
      gains: z.record(z.string(), z.record(z.string(), z.number())),
      winner: z.string().nullable(),
    })
    .optional(),
  boss: z
    .object({
      monster: z.enum(MONSTERS),
      hp: z.number(),
      maxHp: z.number(),
      hearts: z.number(),
      maxHearts: z.number(),
      rounds: z.record(z.string(), z.object({ damage: z.number(), heal: z.number(), heart: z.boolean(), right: z.number(), answered: z.number() })),
      dealt: z.record(z.string(), z.number()),
      result: z.enum(['won', 'lost']).nullable(),
    })
    .optional(),
  bingo: z
    .object({
      size: z.union([z.literal(4), z.literal(5)]),
      winners: z.array(z.object({ uid: z.string(), questionId: z.string(), lines: z.number() })),
    })
    .optional(),
});

/** A student's bingo card (liveSessions/{id}/cards/{uid}): only they and instructors read it. */
export const cardSchema = z.object({ cells: z.array(z.string()), marked: z.array(z.number()) });

/** Server timestamps are read with their local estimate while pending (host's own writes). */
const pendingMillis = timestamp.transform((t) => t.toMillis()).nullable();

/** A student's move in a board game (liveSessions/{id}/moves/{uid}): a pick, a bet or a steal claim. */
export const moveSchema = z.object({
  uid: z.string(),
  kind: z.enum(['pick', 'bet', 'steal']),
  round: z.number(),
  tile: z.string().optional(),
  amount: z.number().optional(),
  at: pendingMillis,
});
export type Move = z.infer<typeof moveSchema>;

export const liveSessionSchema = z.object({
  contentKey: z.string(),
  title: z.string(),
  batchIds: z.array(z.string()),
  hostUid: z.string(),
  createdAt: pendingMillis,
  settings: liveSettingsSchema,
  questionIds: z.array(z.string()),
  phase: z.enum(['lobby', 'open', 'closed', 'revealed', 'final', 'ended']),
  questionIndex: z.number().int(),
  questionId: z.string().nullable(),
  questionOpenedAt: pendingMillis,
  questionTimeSec: z.number().int().nullable(),
  endedAt: pendingMillis,
  /** Voice, video and chat; missing in sessions started before step 15. */
  avSecret: z.string().nullable().default(null),
  avHosts: z.array(z.string()).default([]),
  /** Game modes with teams (step 27): the teams and who is in which. */
  teams: z.array(teamSchema).default([]),
  teamOf: z.record(z.string(), z.string()).default({}),
  game: gameStateSchema.default({ scores: {}, rounds: {} }),
  /** Public sessions (step 39): joined from the link without a batch; voice, video and chat off until the host opens them; who was removed. */
  public: z.boolean().default(false),
  avOff: z.boolean().default(false),
  removed: z.array(z.string()).default([]),
});

/** A team's room secret and members (liveSessions/{id}/teams/{teamId}): only they and instructors read it. */
export const teamDocSchema = z.object({ secret: z.string(), members: z.array(z.string()) });

/** How a team votes on the open question (liveSessions/{id}/teamVotes/{teamId}), for its members. */
export const teamVotesSchema = z.object({ questionId: z.string(), counts: z.record(z.string(), z.number()), answered: z.number(), members: z.number() });

export function parseLiveSession(id: string, data: unknown): LiveSession | undefined {
  const parsed = liveSessionSchema.safeParse(data);
  return parsed.success ? { ...parsed.data, id } : undefined;
}

export const liveNoticeSchema = z.object({ sessionId: z.string(), contentKey: z.string(), title: z.string(), createdAt: millis });

/** `batchId` is null for people who joined a public session from its link (step 39). */
export const participantSchema = z.object({ uid: z.string(), displayName: z.string(), anonymous: z.boolean(), batchId: z.string().nullable(), joinedAt: pendingTimestamp, guest: z.boolean().default(false) });
export type Participant = z.infer<typeof participantSchema>;

export const liveResponseSchema = z.object({
  uid: z.string(),
  questionId: z.string(),
  answer: z.union([z.string(), z.array(z.string()), z.number()]),
  answeredAt: pendingMillis,
  /** Confidence bet (step 29). */
  bet: z.number().int().min(1).max(3).optional(),
});
export type LiveResponseDoc = z.infer<typeof liveResponseSchema>;

export const leaderboardEntrySchema = z.object({ name: z.string(), points: z.number(), rank: z.number(), guest: z.boolean().optional() });

export const liveResultSchema = z.object({
  stats: questionStatsSchema.extend({
    positions: z.record(z.string(), z.number()).optional(),
    /** Confidence bets: bet → answered and right. */
    bets: z.record(z.string(), z.object({ n: z.number(), c: z.number() })).optional(),
  }),
  key: keyEntrySchema.nullable(),
  participants: z.number(),
  leaderboard: z.array(leaderboardEntrySchema).nullable(),
  updatedAt: pendingTimestamp,
});
export type LiveResult = z.infer<typeof liveResultSchema>;

export const liveScoreSchema = z.object({
  points: z.record(z.string(), z.number()),
  correct: z.record(z.string(), z.boolean()),
  total: z.number(),
  rank: z.number(),
  updatedAt: pendingTimestamp,
});
export type LiveScore = z.infer<typeof liveScoreSchema>;

export const reactionSchema = z.object({ emoji: z.string(), at: pendingMillis });

export const qnaSchema = z.object({
  text: z.string(),
  authorUid: z.string(),
  createdAt: pendingMillis,
  votes: z.number(),
  voters: z.array(z.string()),
  answered: z.boolean(),
  hidden: z.boolean(),
});
export type QnaQuestion = z.infer<typeof qnaSchema> & { id: string };

// ---- Reports ----

export const reportSchema = z.object({
  contentKey: z.string(),
  itemId: z.string(),
  excerpt: z.string(),
  category: z.enum(REPORT_CATEGORIES),
  message: z.string(),
  version: z.string(),
  uid: z.string(),
  displayName: z.string(),
  createdAt: pendingMillis,
  status: z.enum(REPORT_STATUSES),
  reply: z.string().nullable(),
  pull: z.number().int().positive().nullable().default(null),
  updatedAt: pendingMillis,
});

export function parseReport(id: string, data: unknown): Report | undefined {
  const parsed = reportSchema.safeParse(data);
  return parsed.success ? { ...parsed.data, id } : undefined;
}
