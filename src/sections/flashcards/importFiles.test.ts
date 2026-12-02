import { describe, expect, it } from 'vitest';
import { cardCount } from '../../content/cards/model';
import { packToZip } from '../../content/importers/cards';
import prepJson from '../../../tests/fixtures/flashcards/clf-c02-1.1.json?raw';
import tableauHtml from '../../../tests/fixtures/flashcards/tableau-excerpt.html?raw';
import { serializePack } from '../../content/cards/serialize';
import { FolderError, githubFolder, importFiles, rawUrl, readGitHubFolder, titleFromName } from './importFiles';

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

describe('GitHub folders', () => {
  it('reads folder links', () => {
    expect(githubFolder('https://github.com/mhoffmann-wbs/PCEP_prep/tree/main/src/content/flashcards')).toEqual({ owner: 'mhoffmann-wbs', repo: 'PCEP_prep', ref: 'main', path: 'src/content/flashcards' });
    expect(githubFolder('https://github.com/o/r/tree/dev/')).toEqual({ owner: 'o', repo: 'r', ref: 'dev', path: '' });
    expect(githubFolder('https://github.com/o/r/blob/main/a.json')).toBeUndefined();
  });

  /** A fake GitHub: the folder listing from the API, file contents from raw.githubusercontent.com. */
  const fakeFetch = (files: Record<string, string>, status = 200) =>
    (async (input: string | URL | Request) => {
      const url = String(input);
      if (url.startsWith('https://api.github.com/')) {
        if (status !== 200) return new Response('{}', { status });
        expect(url).toBe('https://api.github.com/repos/o/r/contents/cards?ref=main');
        const listing = [
          ...Object.keys(files).map((name) => ({ name, type: 'file', download_url: `https://raw.githubusercontent.com/o/r/main/cards/${name}` })),
          { name: 'sub', type: 'dir', download_url: null },
        ];
        return new Response(JSON.stringify(listing));
      }
      const name = url.split('/').pop()!;
      return new Response(files[name] ?? '', { status: files[name] === undefined ? 404 : 200 });
    }) as typeof fetch;
  const folder = { owner: 'o', repo: 'r', ref: 'main', path: 'cards' };

  it('downloads the JSON files of a prep-app folder, which import as one pack', async () => {
    const files = await readGitHubFolder(folder, fakeFetch({ '1.1.json': prepJson, 'index.ts': 'export {}', '1.2.json': '[]' }));
    expect(files.map((f) => f.name)).toEqual(['1.1.json', '1.2.json']);
    const byTask = importFiles(files, 'Cloud', 'task').pack!;
    expect(byTask.subtopics.map((s) => [s.title, s.group, s.cards.length])).toEqual([['1.1', '1', 12]]);
    expect(importFiles(files, 'Cloud').pack!.subtopics).toHaveLength(3);
  });

  it('takes a PracticeHub pack folder as it is', async () => {
    const pack = importFiles([file('index.html', tableauHtml)], '').pack!;
    const packFiles = Object.fromEntries(serializePack(pack).map((f) => [f.path, f.text]));
    const files = await readGitHubFolder(folder, fakeFetch({ ...packFiles, 'notes.json': '[]' }));
    expect(files.map((f) => f.name).sort()).toEqual(Object.keys(packFiles).sort());
    expect(importFiles(files, '').pack).toEqual(pack);
  });

  it('explains missing folders and GitHub\'s limit', async () => {
    await expect(readGitHubFolder(folder, fakeFetch({}, 404))).rejects.toEqual(new FolderError('notFound'));
    await expect(readGitHubFolder(folder, fakeFetch({}, 403))).rejects.toEqual(new FolderError('rateLimited'));
    await expect(readGitHubFolder(folder, fakeFetch({ 'readme.txt': 'x' }))).rejects.toEqual(new FolderError('empty'));
  });
});
