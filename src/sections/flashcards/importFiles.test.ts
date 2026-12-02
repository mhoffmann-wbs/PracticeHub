import { describe, expect, it } from 'vitest';
import { cardCount } from '../../content/cards/model';
import { packToZip } from '../../content/importers/cards';
import prepJson from '../../../tests/fixtures/flashcards/clf-c02-1.1.json?raw';
import tableauHtml from '../../../tests/fixtures/flashcards/tableau-excerpt.html?raw';
import { importFiles, rawUrl, titleFromName } from './importFiles';

const file = (name: string, content: string | Uint8Array) => ({ name, bytes: typeof content === 'string' ? new TextEncoder().encode(content) : content });

describe('importFiles', () => {
  it('picks the importer by file name', () => {
    expect(cardCount(importFiles([file('1.1.json', prepJson), file('1.2.json', '[]')], 'AWS').pack!)).toBe(12);
    expect(importFiles([file('index.html', tableauHtml)], '').pack?.meta.title).toBe('Tableau Desktop Foundations Flashcards');
    expect(cardCount(importFiles([file('deck.tsv', 'Q\tA\n')], 'Deck').pack!)).toBe(1);
    const pack = importFiles([file('index.html', tableauHtml)], '').pack!;
    expect(importFiles([file('pack.zip', packToZip(pack))], '').pack?.subtopics.length).toBe(3);
    expect(importFiles([file('a.csv', 'x,y'), file('b.csv', 'x,y')], '').issues[0]?.message).toMatch(/several files/);
    expect(importFiles([file('notes.docx', 'x')], '').issues[0]?.message).toMatch(/unknown file type/);
  });

  it('reads GitHub file pages from raw.githubusercontent.com', () => {
    expect(rawUrl('https://github.com/mhoffmann-wbs/CLF-C02_prep/blob/main/src/content/flashcards/1.1.json')).toBe(
      'https://raw.githubusercontent.com/mhoffmann-wbs/CLF-C02_prep/main/src/content/flashcards/1.1.json',
    );
    expect(rawUrl(' https://example.org/cards.csv ')).toBe('https://example.org/cards.csv');
    expect(titleFromName('https://x.org/a/clf-c02_1.1.json?raw=1')).toBe('clf c02 1.1');
  });
});
