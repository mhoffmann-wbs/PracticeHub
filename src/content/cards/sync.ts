import type { Card, Pack, Subtopic } from './model.ts';

// Pulling changes from where a pack was imported (docs/plan/09-flashcards.md): the source is imported
// again and compared with the pack card by card (ids are stable, so review progress stays). The pack's
// own details (title, courses, intro, order) are kept; the editor shows the changes to pick from.

type SubtopicName = { title: string; group?: string };

export type PackChange =
  /** A card the source has and the pack hasn't; it goes into `subtopic`, created from `create` if missing. */
  | { kind: 'added'; card: Card; subtopic: string; create?: SubtopicName }
  /** A card whose text differs in the source (`before` is the pack's). */
  | { kind: 'changed'; card: Card; before: Card; subtopic: string }
  /** A card only the pack has: deleted from the source, or added in the app. */
  | { kind: 'removed'; card: Card; subtopic: string }
  /** A subtopic with another title or group in the source. */
  | { kind: 'renamed'; subtopic: string; to: SubtopicName; from: SubtopicName };

const same = (a: Card, b: Card) => a.front.trim() === b.front.trim() && a.back.trim() === b.back.trim();
const name = (s: SubtopicName): SubtopicName => ({ title: s.title, ...(s.group ? { group: s.group } : {}) });
const sameName = (a: SubtopicName, b: SubtopicName) => a.title === b.title && (a.group ?? '') === (b.group ?? '');

/** What pulling `source` (the source imported again) into `pack` would change. */
export function diffPacks(pack: Pack, source: Pack): PackChange[] {
  const local = new Map(pack.subtopics.flatMap((s) => s.cards.map((c) => [c.id, { card: c, subtopic: s.id }] as const)));
  const sourceSubtopic = new Map(source.subtopics.flatMap((s) => s.cards.map((c) => [c.id, s.id] as const)));
  const changes: PackChange[] = [];

  for (const s of source.subtopics) {
    const mine = pack.subtopics.find((p) => p.id === s.id);
    if (mine && !sameName(mine, s)) changes.push({ kind: 'renamed', subtopic: s.id, to: name(s), from: name(mine) });
    // New cards join the pack's subtopic that holds their neighbours from the source (the pack may
    // be grouped differently), else the subtopic with the source's id, else a new one.
    const home = pack.subtopics.find((p) => p.cards.some((c) => sourceSubtopic.get(c.id) === s.id)) ?? mine;
    for (const card of s.cards) {
      const have = local.get(card.id);
      if (!have) changes.push({ kind: 'added', card, subtopic: home?.id ?? s.id, ...(home ? {} : { create: name(s) }) });
      else if (!same(have.card, card)) changes.push({ kind: 'changed', card, before: have.card, subtopic: have.subtopic });
    }
  }
  for (const [id, { card, subtopic }] of local) if (!sourceSubtopic.has(id)) changes.push({ kind: 'removed', card, subtopic });
  return changes;
}

/** The pack with the chosen changes applied. */
export function applyChanges(pack: Pack, changes: readonly PackChange[]): Pack {
  const subtopics: Subtopic[] = pack.subtopics.map((s) => ({ ...s, cards: [...s.cards] }));
  const find = (id: string) => subtopics.find((s) => s.id === id);
  for (const change of changes) {
    switch (change.kind) {
      case 'renamed': {
        const s = find(change.subtopic);
        if (s) {
          s.title = change.to.title;
          if (change.to.group) s.group = change.to.group;
          else delete s.group;
        }
        break;
      }
      case 'changed': {
        const s = find(change.subtopic);
        if (s) s.cards = s.cards.map((c) => (c.id === change.card.id ? change.card : c));
        break;
      }
      case 'removed': {
        const s = find(change.subtopic);
        if (s) s.cards = s.cards.filter((c) => c.id !== change.card.id);
        break;
      }
      case 'added': {
        let s = find(change.subtopic);
        if (!s) {
          s = { id: change.subtopic, ...name(change.create ?? { title: change.subtopic }), cards: [] };
          subtopics.push(s);
        }
        if (!s.cards.some((c) => c.id === change.card.id)) s.cards.push(change.card);
        break;
      }
    }
  }
  return { ...pack, meta: { ...pack.meta, subtopics: subtopics.map((s) => ({ id: s.id, ...name(s) })) }, subtopics };
}
