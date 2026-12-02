import { z } from 'zod';
import { readStored, writeStored } from '../lib/storage';

// Per-entry progress details (a card's review state, a task's progress) kept in the browser as
// well, the moment they change. Progress is written to Firestore at most every 30 s, and a write
// started while the page unloads may not finish; with this copy a reload loses nothing. Each entry
// carries `u`, the time it changed, so the newer copy wins (this browser's or the account's from
// another device). No Firebase here, so it's tested on its own.

export type Stamped = { u?: number };

/** For each entry, the copy changed last; on a tie the second one. */
export function mergeNewest<T extends Stamped>(a: Readonly<Record<string, T>>, b: Readonly<Record<string, T>>): Record<string, T> {
  const merged: Record<string, T> = { ...a };
  for (const [id, value] of Object.entries(b)) if ((value.u ?? 0) >= (merged[id]?.u ?? 0)) merged[id] = value;
  return merged;
}

/** Entries that parse with `schema`; the rest count as missing. */
export function parseEntries<T>(details: Record<string, unknown> | undefined, schema: z.ZodType<T>): Record<string, T> {
  const result: Record<string, T> = {};
  for (const [id, value] of Object.entries(details ?? {})) {
    const parsed = schema.safeParse(value);
    if (parsed.success) result[id] = parsed.data;
  }
  return result;
}

const cacheKey = (uid: string, key: string) => `progressCache.${uid}.${key}`;

export const readCache = <T>(uid: string, key: string, schema: z.ZodType<T>): Record<string, T> => readStored(cacheKey(uid, key), z.record(z.string(), schema)) ?? {};

export function writeCache<T>(uid: string, key: string, schema: z.ZodType<T>, id: string, value: T) {
  writeStored(cacheKey(uid, key), { ...readCache(uid, key, schema), [id]: value });
}
