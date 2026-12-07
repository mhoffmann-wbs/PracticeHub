import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { readStored, writeStored } from '../lib/storage';
import { useToast } from '../ui/Toast';

// Unpublished edits are kept in this browser (ph.drafts), so closing the tab loses nothing.

const draftsSchema = z.record(z.string(), z.object({ text: z.string(), at: z.number() }));
const KEY = 'drafts';

const load = () => readStored(KEY, draftsSchema) ?? {};

export interface Draft {
  key: string;
  text: string;
  at: number;
}

/** The drafts whose key starts with `prefix`, newest first. */
export const listDrafts = (prefix: string): Draft[] =>
  Object.entries(load())
    .filter(([key]) => key.startsWith(prefix))
    .map(([key, d]) => ({ key, ...d }))
    .sort((a, b) => b.at - a.at);

export const readDraft = (key: string): Draft | undefined => {
  const draft = load()[key];
  return draft && { key, ...draft };
};

export const saveDraft = (key: string, text: string) => writeStored(KEY, { ...load(), [key]: { text, at: Date.now() } });

export const removeDraft = (key: string) => writeStored(KEY, Object.fromEntries(Object.entries(load()).filter(([k]) => k !== key)));

interface Pending {
  key: string;
  text: string;
  pristine: string;
}

/** Returns whether the draft could be kept (the browser's storage may be full). */
const persist = ({ key, text, pristine }: Pending) => {
  const drafts = load();
  if (text === pristine) delete drafts[key];
  else drafts[key] = { text, at: Date.now() };
  return writeStored(KEY, drafts);
};

/**
 * Saves `text` under `key` a second after it last changed, unless it equals `pristine` (the
 * published version). Returns the draft found when the editor opened, if it differs. Says so
 * once when the draft can't be kept, until saving works again.
 */
export function useDraft(key: string, text: string, pristine: string) {
  const { t } = useTranslation();
  const toast = useToast();
  const [found] = useState(() => {
    const draft = load()[key];
    return draft && draft.text !== pristine ? draft : undefined;
  });
  const failed = useRef(false);
  const save = (p: Pending) => {
    const ok = persist(p);
    if (!ok && !failed.current) toast(t('publish.draftNotSaved'), 'error');
    failed.current = !ok;
  };

  /** What to save when the editor closes before the timer fired; null once saved or discarded. */
  const pending = useRef<Pending | null>(null);
  useEffect(() => {
    const current = { key, text, pristine };
    pending.current = current;
    const timer = setTimeout(() => {
      save(current);
      if (pending.current === current) pending.current = null;
    }, 1000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, text, pristine]);

  // Leaving the page right after typing still keeps the change.
  useEffect(() => {
    return () => {
      if (pending.current) persist(pending.current);
    };
  }, []);

  return {
    found,
    discard: () => {
      pending.current = null;
      removeDraft(key);
    },
  };
}
