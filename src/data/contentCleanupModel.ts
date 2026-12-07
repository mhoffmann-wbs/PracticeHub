import { z } from 'zod';
import { readStored, removeStored, writeStored } from '../lib/storage';

// Cleaning up after items deleted from the library (docs/plan/41-deleting-content.md). The
// catalog lists their keys (content/deleted.yml); each browser cleans up once per deleted item:
// what the user keeps about it (progress, attempts, browser copies), and as an instructor what the
// class has about it (assignments, results, reports, their live sessions). What was done is kept
// in ph.contentCleanup.{uid}. No Firebase here (contentCleanup.ts does the Firestore part).

export type CleanupPart = 'own' | 'class';

const doneSchema = z.object({ own: z.array(z.string()).default([]), class: z.array(z.string()).default([]) });
const doneKey = (uid: string) => `contentCleanup.${uid}`;

/** The deleted keys each part still has to clean up (`class` only for instructors). */
export function pendingCleanup(uid: string, deleted: readonly string[], instructor: boolean): Record<CleanupPart, string[]> {
  const done = readStored(doneKey(uid), doneSchema) ?? { own: [], class: [] };
  return {
    own: deleted.filter((k) => !done.own.includes(k)),
    class: instructor ? deleted.filter((k) => !done.class.includes(k)) : [],
  };
}

export function markCleanedUp(uid: string, part: CleanupPart, keys: readonly string[]) {
  const done = readStored(doneKey(uid), doneSchema) ?? { own: [], class: [] };
  writeStored(doneKey(uid), { ...done, [part]: [...new Set([...done[part], ...keys])] });
}

/**
 * Browser keys (without "ph.") holding something about one item end with its content key:
 * progressCache.{uid}.{key}, guestItem.{uid}.{key}, attempt.{key}, warmupCode.{key},
 * cardSelection.{key}. Content keys contain no dots.
 */
export const isItemStorageKey = (storageKey: string, keys: ReadonlySet<string>) => keys.has(storageKey.slice(storageKey.lastIndexOf('.') + 1));

export function forgetItemsInBrowser(keys: readonly string[]) {
  const set = new Set(keys);
  removeStored((k) => isItemStorageKey(k, set));
}

/** Splits keys into groups Firestore's `in` filter accepts (at most 30 values). */
export function chunks<T>(values: readonly T[], size = 30): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < values.length; i += size) result.push(values.slice(i, i + size));
  return result;
}
