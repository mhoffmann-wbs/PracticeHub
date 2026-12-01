import { useEffect, useState } from 'react';
import { z } from 'zod';
import { readStored, writeStored } from '../lib/storage';

// Unpublished edits are kept in this browser (ph.drafts), so closing the tab loses nothing.

const draftsSchema = z.record(z.string(), z.object({ text: z.string(), at: z.number() }));
const KEY = 'drafts';

const load = () => readStored(KEY, draftsSchema) ?? {};

/**
 * Saves `text` under `key` a second after it last changed, unless it equals `pristine` (the
 * published version). Returns the draft found when the editor opened, if it differs.
 */
export function useDraft(key: string, text: string, pristine: string) {
  const [found] = useState(() => {
    const draft = load()[key];
    return draft && draft.text !== pristine ? draft : undefined;
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      const drafts = load();
      if (text === pristine) delete drafts[key];
      else drafts[key] = { text, at: Date.now() };
      writeStored(KEY, drafts);
    }, 1000);
    return () => clearTimeout(timer);
  }, [key, text, pristine]);

  return { found, discard: () => writeStored(KEY, Object.fromEntries(Object.entries(load()).filter(([k]) => k !== key))) };
}
