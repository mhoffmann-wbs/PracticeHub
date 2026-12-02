import { Timestamp } from 'firebase/firestore';
import { z } from 'zod';

const pendingTimestamp = z.instanceof(Timestamp).nullable();

/** One item's line in summaries/{uid}.items. */
export const summaryEntrySchema = z.object({
  type: z.string(),
  percent: z.number().default(0),
  completed: z.boolean().default(false),
  score: z.number().optional(),
  maxScore: z.number().optional(),
  timeSpentSec: z.number().default(0),
  lastActiveAt: pendingTimestamp.optional(),
});
export type SummaryEntry = z.infer<typeof summaryEntrySchema>;

export const summarySchema = z.object({
  items: z.record(z.string(), z.unknown()).default({}),
  lastActiveAt: pendingTimestamp.optional(),
  totalTimeSec: z.number().default(0),
  /** The batches the student is in and their display name, kept up to date by their session: instructors' overviews query by batch. */
  batches: z.array(z.string()).default([]),
  name: z.string().optional(),
});

export interface Summary {
  items: Record<string, SummaryEntry>;
  lastActiveAt?: Date;
  totalTimeSec: number;
  batches: string[];
  name?: string;
}

/** Parses a summary document; malformed item entries are skipped rather than failing the whole summary. */
export function parseSummary(data: unknown): Summary {
  const parsed = summarySchema.safeParse(data ?? {});
  if (!parsed.success) return { items: {}, totalTimeSec: 0, batches: [] };
  const items: Record<string, SummaryEntry> = {};
  for (const [key, value] of Object.entries(parsed.data.items)) {
    const entry = summaryEntrySchema.safeParse(value);
    if (entry.success) items[key] = entry.data;
  }
  return { items, lastActiveAt: parsed.data.lastActiveAt?.toDate(), totalTimeSec: parsed.data.totalTimeSec, batches: parsed.data.batches, ...(parsed.data.name ? { name: parsed.data.name } : {}) };
}

export type ItemStatus = 'notStarted' | 'inProgress' | 'done';

export const statusOf = (entry?: SummaryEntry): ItemStatus => (!entry ? 'notStarted' : entry.completed ? 'done' : 'inProgress');
