import { createHash } from 'node:crypto';
import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { loadSqlJs } from './datasets.ts';
import { buildAnkiPackage, noteGuid, sha1, stableId } from '../src/runners/ankiCore.ts';

describe('Anki packages', () => {
  it('computes SHA-1 like Node', () => {
    for (const text of ['', 'abc', 'x'.repeat(1000), 'Größe ✓']) {
      expect(sha1(new TextEncoder().encode(text))).toBe(createHash('sha1').update(text).digest('hex'));
    }
  });

  it('keeps ids and guids stable', () => {
    expect(stableId('deck:a')).toBe(stableId('deck:a'));
    expect(stableId('deck:a')).not.toBe(stableId('deck:b'));
    expect(noteGuid('pack/c-01')).toBe(noteGuid('pack/c-01'));
    expect(noteGuid('pack/c-01')).not.toBe(noteGuid('pack/c-02'));
  });

  it('builds a collection Anki can import: decks, note type, notes, cards and media', async () => {
    const SQL = await loadSqlJs();
    const apkg = buildAnkiPackage(SQL, {
      name: 'SQL basics',
      now: 1_700_000_000_000,
      notes: [
        { guid: 'g1', deck: 'PracticeHub::SQL basics::Filtering', front: '<p>Which clause filters rows?</p>', back: '<p><code>WHERE</code></p><img src="sql-basics-where.svg">', tags: ['sql', 'filtering rows'] },
        { guid: 'g2', deck: 'PracticeHub::SQL basics::Grouping', front: '<p>Which clause filters groups?</p>', back: '<p><code>HAVING</code></p>', tags: [] },
      ],
      media: { 'sql-basics-where.svg': new TextEncoder().encode('<svg/>') },
    });
    const files = unzipSync(apkg);
    expect(Object.keys(files).sort()).toEqual(['0', 'collection.anki2', 'media']);
    expect(JSON.parse(strFromU8(files.media!))).toEqual({ 0: 'sql-basics-where.svg' });
    expect(strFromU8(files['0']!)).toBe('<svg/>');

    const db = new SQL.Database(files['collection.anki2']);
    const [col] = db.exec('SELECT ver, models, decks FROM col');
    const [ver, models, decks] = col!.values[0] as [number, string, string];
    expect(ver).toBe(11);
    const deckNames = Object.values(JSON.parse(decks) as Record<string, { name: string }>).map((d) => d.name).sort();
    expect(deckNames).toEqual(['Default', 'PracticeHub', 'PracticeHub::SQL basics', 'PracticeHub::SQL basics::Filtering', 'PracticeHub::SQL basics::Grouping']);
    const model = Object.values(JSON.parse(models) as Record<string, { name: string; flds: { name: string }[] }>)[0]!;
    expect(model.name).toBe('PracticeHub SQL basics');
    expect(model.flds.map((f) => f.name)).toEqual(['Front', 'Back']);

    const notes = db.exec('SELECT guid, tags, flds, sfld, csum FROM notes ORDER BY id')[0]!.values;
    expect(notes[0]).toEqual(['g1', ' sql filtering_rows ', '<p>Which clause filters rows?</p>\x1f<p><code>WHERE</code></p><img src="sql-basics-where.svg">', 'Which clause filters rows?', parseInt(sha1(new TextEncoder().encode('Which clause filters rows?')).slice(0, 8), 16)]);
    expect(notes[1]![1]).toBe('');
    const cards = db.exec('SELECT c.nid = n.id, c.did, c.type, c.queue, c.due FROM cards c JOIN notes n ON n.id = c.nid ORDER BY c.id')[0]!.values;
    const deckIds = JSON.parse(decks) as Record<string, { name: string }>;
    expect(cards.map(([same, did, type, queue, due]) => [same, deckIds[String(did)]!.name, type, queue, due])).toEqual([
      [1, 'PracticeHub::SQL basics::Filtering', 0, 0, 1],
      [1, 'PracticeHub::SQL basics::Grouping', 0, 0, 2],
    ]);
    db.close();
  });
});
