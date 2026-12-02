import { z } from 'zod';
import type { Pack } from '../../content/cards/model';
import { parsePack } from '../../content/cards/parse';
import { serializePack } from '../../content/cards/serialize';
import { readStored, writeStored } from '../../lib/storage';
import { cardStateSchema, type CardState, type CardStates } from './srs';

// The student's own flashcard packs and their review state, kept in this browser only
// (ph.myPacks, ph.cardStates.<id>). A pack is stored as its files, the same format as in the repo.

const myPackSchema = z.object({ id: z.string(), files: z.array(z.object({ path: z.string(), text: z.string() })), updatedAt: z.number() });
type StoredPack = z.infer<typeof myPackSchema>;
export interface MyPack {
  id: string;
  pack: Pack;
  updatedAt: number;
}

const PACKS = 'myPacks';
const statesKey = (id: string) => `cardStates.${id}`;

const stored = (): StoredPack[] => readStored(PACKS, z.array(myPackSchema)) ?? [];

export function loadMyPacks(): MyPack[] {
  return stored()
    .flatMap((p) => {
      const pack = parsePack(p.files, '', { draft: true }).pack;
      return pack ? [{ id: p.id, pack, updatedAt: p.updatedAt }] : [];
    })
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export const getMyPack = (id: string) => loadMyPacks().find((p) => p.id === id);

/** Saves (creates or replaces) a pack; returns its id. */
export function saveMyPack(pack: Pack, id: string = crypto.randomUUID()): string {
  writeStored(PACKS, [{ id, files: serializePack(pack), updatedAt: Date.now() }, ...stored().filter((p) => p.id !== id)]);
  return id;
}

export function deleteMyPack(id: string): void {
  writeStored(PACKS, stored().filter((p) => p.id !== id));
  writeStored(statesKey(id), null);
}

export const loadMyStates = (id: string): CardStates => readStored(statesKey(id), z.record(z.string(), cardStateSchema)) ?? {};

export function saveMyState(id: string, cardId: string, state: CardState): void {
  writeStored(statesKey(id), { ...loadMyStates(id), [cardId]: state });
}
