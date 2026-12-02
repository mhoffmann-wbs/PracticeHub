import { describe, expect, it } from 'vitest';
import { draftPack } from '../importers/cards';
import type { Pack, Subtopic } from './model';
import { applyChanges, diffPacks } from './sync';

const card = (id: string, front = `Q ${id}`, back = `A ${id}`) => ({ id, front, back });
const pack = (subtopics: Subtopic[], title = 'Pack'): Pack => draftPack(title, subtopics);

describe('pulling changes from a pack\'s source', () => {
  // The pack as published: grouped per task, one card edited here, one added here.
  const mine = pack(
    [
      { id: '1-1', title: 'Benefits (my title)', group: 'Domain 1', cards: [card('a'), card('b', 'Q b, edited here'), card('mine')] },
      { id: '2-1', title: '2.1', cards: [card('c')] },
    ],
    'My pack',
  );
  // The source now: "b" back to its text, "a" fixed, "d" new next to "a", "c" deleted, a new subtopic 3.1.
  const source = pack([
    { id: '1-1', title: '1.1 Benefits', group: '1 Cloud', cards: [card('a', 'Q a', 'A a, fixed'), card('b'), card('d')] },
    { id: '2-1', title: '2.1', cards: [] },
    { id: '3-1', title: '3.1 Compute', group: '3 Services', cards: [card('e')] },
  ]);

  it('lists new, changed and deleted cards and renamed subtopics', () => {
    expect(diffPacks(mine, source)).toEqual([
      { kind: 'renamed', subtopic: '1-1', from: { title: 'Benefits (my title)', group: 'Domain 1' }, to: { title: '1.1 Benefits', group: '1 Cloud' } },
      { kind: 'changed', card: card('a', 'Q a', 'A a, fixed'), before: card('a'), subtopic: '1-1' },
      { kind: 'changed', card: card('b'), before: card('b', 'Q b, edited here'), subtopic: '1-1' },
      { kind: 'added', card: card('d'), subtopic: '1-1' },
      { kind: 'added', card: card('e'), subtopic: '3-1', create: { title: '3.1 Compute', group: '3 Services' } },
      { kind: 'removed', card: card('mine'), subtopic: '1-1' },
      { kind: 'removed', card: card('c'), subtopic: '2-1' },
    ]);
    expect(diffPacks(source, source)).toEqual([]);
  });

  it('applies the chosen changes and keeps the pack\'s own details', () => {
    const changes = diffPacks(mine, source).filter((c) => !(c.kind === 'removed' && c.card.id === 'mine') && c.kind !== 'renamed');
    const pulled = applyChanges(mine, changes);
    expect(pulled.meta.title).toBe('My pack');
    expect(pulled.subtopics).toEqual([
      { id: '1-1', title: 'Benefits (my title)', group: 'Domain 1', cards: [card('a', 'Q a', 'A a, fixed'), card('b'), card('mine'), card('d')] },
      { id: '2-1', title: '2.1', cards: [] },
      { id: '3-1', title: '3.1 Compute', group: '3 Services', cards: [card('e')] },
    ]);
    expect(pulled.meta.subtopics.map((s) => s.id)).toEqual(['1-1', '2-1', '3-1']);
    expect(mine.subtopics[0]!.cards).toHaveLength(3);
  });

  it('puts new cards beside their neighbours when the pack is grouped differently', () => {
    // The pack has one subtopic per task, the source one per objective.
    const byTask = pack([{ id: '1-1', title: '1.1', cards: [card('a'), card('b')] }]);
    const byObjective = pack([
      { id: '1-1-1', title: '1.1.1', cards: [card('a'), card('new')] },
      { id: '1-1-2', title: '1.1.2', cards: [card('b')] },
    ]);
    expect(diffPacks(byTask, byObjective)).toEqual([{ kind: 'added', card: card('new'), subtopic: '1-1' }]);
  });
});
