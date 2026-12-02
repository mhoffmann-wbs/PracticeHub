import { describe, expect, it } from 'vitest';
import type { CardsItem } from '../../content/cards/model';
import { ankiPackage } from './anki';

const item: CardsItem = {
  key: 'cards:sql',
  id: 'sql',
  title: 'SQL :: basics',
  courses: ['data-analytics'],
  topics: ['sql'],
  lang: 'en',
  intro: '',
  newPerDay: 20,
  images: ['where.svg'],
  subtopics: [
    { id: 'filter', title: 'Filtering', cards: [{ id: 'c-1', front: 'Which clause filters rows?', back: '`WHERE`\n\n![Rows](images/where.svg) ![Other](https://example.com/x.png)' }] },
    { id: 'group', title: 'Grouping', group: 'Aggregation', topics: ['aggregation'], cards: [{ id: 'c-2', front: 'Filters groups?', back: '`HAVING`' }] },
  ],
};

describe('ankiPackage', () => {
  it('renders cards as HTML in a deck per subtopic, with the pack images as media', async () => {
    const fetched: string[] = [];
    const fakeFetch = (async (url: string) => {
      fetched.push(url);
      return new Response(new Uint8Array([60, 115, 118, 103, 47, 62]));
    }) as typeof fetch;
    const pkg = await ankiPackage(item, 1, fakeFetch);
    expect(pkg.notes.map((n) => [n.deck, n.tags])).toEqual([
      ['PracticeHub::SQL : basics::Filtering', ['sql']],
      ['PracticeHub::SQL : basics::Aggregation::Grouping', ['aggregation']],
    ]);
    expect(pkg.notes[0]!.front).toBe('<p>Which clause filters rows?</p>');
    expect(pkg.notes[0]!.back).toContain('<img src="sql-where.svg" alt="Rows"');
    expect(pkg.notes[0]!.back).toContain('src="https://example.com/x.png"');
    expect(fetched).toEqual(['/content/cards/sql/images/where.svg']);
    expect(Object.keys(pkg.media)).toEqual(['sql-where.svg']);
    // The same card gets the same guid every time (importing again updates it).
    expect((await ankiPackage(item, 2, fakeFetch)).notes[0]!.guid).toBe(pkg.notes[0]!.guid);
  });
});
