import { z } from 'zod';
import { contentUrl, fetchJson } from '../../catalog/store';
import { warmupKeySchema, type WarmupKey } from '../../content/warmups/model';
import { readStored, removeStored, writeStored } from '../../lib/storage';

// A student's work on a warmup: their code (this browser, ph.warmupCode.<key>) and per task
// whether it's solved, how often they checked and whether they looked at the solution (progress
// details, cached in the browser; `u` is when it changed).

export const taskProgressSchema = z.object({
  solved: z.boolean().default(false),
  attempts: z.number().default(0),
  viewed: z.boolean().default(false),
  u: z.number().optional(),
});
export type TaskProgress = z.infer<typeof taskProgressSchema>;

const codeKey = (key: string) => `warmupCode.${key}`;
const codeSchema = z.record(z.string(), z.string());

export const loadCode = (key: string, taskId: string): string | undefined => readStored(codeKey(key), codeSchema)?.[taskId];

export function saveCode(key: string, taskId: string, code: string) {
  writeStored(codeKey(key), { ...(readStored(codeKey(key), codeSchema) ?? {}), [taskId]: code });
}

/** Forgets the student's code for every task of a warmup (back to the starters). */
export const clearCode = (key: string) => removeStored((k) => k === codeKey(key));

/** Loads a warmup's solutions, once (only to check or to show them). */
export function warmupKeyLoader(id: string, version: string) {
  let pending: Promise<WarmupKey> | undefined;
  return () => (pending ??= fetchJson(`${contentUrl(`warmup/${id}.key.json`)}?v=${version}`).then((json) => warmupKeySchema.parse(json)));
}
