import { Timestamp } from 'firebase/firestore';
import { z } from 'zod';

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
