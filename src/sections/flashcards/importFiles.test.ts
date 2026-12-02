import { describe, expect, it } from 'vitest';
import { cardCount } from '../../content/cards/model';
import { packToZip } from '../../content/importers/cards';
import prepJson from '../../../tests/fixtures/flashcards/clf-c02-1.1.json?raw';
import tableauHtml from '../../../tests/fixtures/flashcards/tableau-excerpt.html?raw';
import { serializePack } from '../../content/cards/serialize';
import pcepBlueprint from '../../../tests/fixtures/flashcards/pcep-blueprint.ts.txt?raw';
import pcep221 from '../../../tests/fixtures/flashcards/pcep-2.2.1.json?raw';
import { FolderError, githubFolder, importedFrom, importFiles, importSource, loadUrl, rawUrl, readGitHubFolder, titleFromName } from './importFiles';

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

  it('names prep-app subtopics from the blueprint.ts beside the folder', async () => {
    const requested: string[] = [];
    const fetchImpl = fakeFetch({ '2.2.1.json': pcep221, 'blueprint.ts': pcepBlueprint });
    const files = await readGitHubFolder(folder, (async (url: string) => (requested.push(String(url)), fetchImpl(url))) as typeof fetch);
    expect(requested).toContain('https://raw.githubusercontent.com/o/r/main/blueprint.ts');
    expect(files.map((f) => f.name)).toEqual(['2.2.1.json', 'blueprint.ts']);
    expect(importFiles(files, 'PCEP').pack?.meta.subtopics).toEqual([{ id: '2-2-1', title: '2.2.1 Create condition-controlled loops using while', group: '2.2 Iterative Execution' }]);
    // Chosen by hand, it works the same; on its own it says what's missing.
    expect(importFiles([file('2.2.1.json', pcep221), file('blueprint.ts', pcepBlueprint)], 'PCEP').pack?.subtopics[0]?.title).toMatch(/^2\.2\.1 Create/);
    expect(importFiles([file('blueprint.ts', pcepBlueprint)], 'PCEP').issues[0]?.message).toMatch(/choose the JSON files/);
  });

  it('loads single files by link, and a pack\'s source again', async () => {
    const fetchImpl = (async (input: string) => {
      const url = String(input);
      if (url === 'https://raw.githubusercontent.com/o/r/main/src/content/flashcards/2.2.1.json') return new Response(pcep221);
      if (url === 'https://raw.githubusercontent.com/o/r/main/src/content/blueprint.ts') return new Response(pcepBlueprint);
      return new Response('', { status: 404 });
    }) as typeof fetch;
    const link = 'https://github.com/o/r/blob/main/src/content/flashcards/2.2.1.json';
    const loaded = await loadUrl(link, fetchImpl);
    expect(loaded.files.map((f) => f.name)).toEqual(['https://raw.githubusercontent.com/o/r/main/src/content/flashcards/2.2.1.json', 'blueprint.ts']);
    const source = importedFrom(link, loaded.files, 'task');
    expect(source).toEqual({ url: link, grouping: 'task' });
    expect((await importSource(source, 'PCEP', fetchImpl)).pack?.meta.subtopics).toEqual([{ id: '2-2', title: '2.2 Iterative Execution', group: '2 Control Flow: Conditional Blocks and Loops' }]);
    expect(importedFrom('https://x.org/deck.csv', [file('deck.csv', 'a,b')], 'task')).toEqual({ url: 'https://x.org/deck.csv' });
    await expect(loadUrl('https://github.com/o/r/blob/main/missing.json', fetchImpl)).rejects.toThrow('404');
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
