import { Timestamp } from 'firebase/firestore';
import { z } from 'zod';
import type { Assignment } from './assignmentModel';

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
export type Member = z.infer<typeof memberSchema>;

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
