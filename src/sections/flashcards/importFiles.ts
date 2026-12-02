import { z } from 'zod';
import type { ImportedFrom } from '../../content/cards/model';
import { parsePack } from '../../content/cards/parse';
import { blueprintTitles } from '../../content/importers/blueprint';
import { importDelimited, importHtmlDeck, importPrepJson, packFromZip, type ImportResult, type PrepGrouping } from '../../content/importers/cards';

// Picks the importer for uploaded or downloaded files by their names (docs/plan/09-flashcards.md),
// and reads GitHub folders.

export interface InputFile {
  name: string;
  bytes: Uint8Array;
}

const text = (f: InputFile) => new TextDecoder().decode(f.bytes).replace(/\r\n?/g, '\n');
const extension = (name: string) => /\.([a-z0-9]+)$/i.exec(name.split('?')[0] ?? '')?.[1]?.toLowerCase() ?? '';

const baseName = (name: string) => name.split('?')[0]!.split('/').pop() ?? name;

/**
 * The format of a file; several prep-app JSON files can go into one pack, as can the Markdown
 * files of a pack folder (with its pack.md); other formats one at a time. A prep app's
 * blueprint.ts among JSON files names their subtopics.
 */
export function importFiles(all: readonly InputFile[], title: string, grouping: PrepGrouping = 'objective'): ImportResult {
  const blueprints = all.filter((f) => extension(f.name) === 'ts');
  const files = all.filter((f) => extension(f.name) !== 'ts');
  const kinds = new Set(files.map((f) => extension(f.name)));
  const fail = (message: string): ImportResult => ({ issues: [{ severity: 'error', file: all[0]?.name ?? '', message }] });
  if (!files.length) return fail(blueprints.length ? 'a blueprint.ts only names the subtopics: choose the JSON files with it' : 'no file');
  if (kinds.size === 1 && kinds.has('json')) {
    const titles = new Map(blueprints.flatMap((f) => [...blueprintTitles(text(f))]));
    return importPrepJson(files.map((f) => ({ name: f.name, text: text(f) })), title, grouping, titles);
  }
  if (kinds.size === 1 && kinds.has('md')) {
    if (!files.some((f) => baseName(f.name) === 'pack.md')) return fail('Markdown files need the pack.md of their pack');
    const { pack, issues } = parsePack(files.map((f) => ({ path: baseName(f.name), text: text(f) })), '', { draft: true });
    return { pack, issues };
  }
  if (files.length > 1) return fail('several files only work for prep-app JSON files');
  const [file] = files as [InputFile];
  switch (extension(file.name)) {
    case 'html':
    case 'htm':
      return importHtmlDeck(text(file), file.name);
    case 'csv':
    case 'tsv':
    case 'txt':
      return importDelimited(text(file), title, file.name);
    case 'zip':
      return packFromZip(file.bytes, file.name);
    default:
      return fail('unknown file type: use .json, .html, .csv, .tsv, .txt or .zip');
  }
}

export interface GitHubFolder {
  owner: string;
  repo: string;
  ref: string;
  path: string;
}

/** A folder link (github.com/<owner>/<repo>/tree/<branch>/<path>); branch names with "/" aren't supported. */
export function githubFolder(url: string): GitHubFolder | undefined {
  const m = /^https:\/\/github\.com\/([^/]+)\/([^/]+)\/tree\/([^/]+)\/?(.*?)\/?$/.exec(url.trim());
  return m ? { owner: m[1]!, repo: m[2]!, ref: m[3]!, path: m[4]! } : undefined;
}

const contentsSchema = z.array(z.object({ name: z.string(), type: z.string(), download_url: z.string().nullable() }));

export class FolderError extends Error {
  constructor(readonly reason: 'notFound' | 'rateLimited' | 'empty' | 'failed') {
    super(reason);
  }
}

/**
 * The importable files of a public GitHub folder: listed with GitHub's API (one request; 60 an
 * hour per network without signing in), downloaded from raw.githubusercontent.com. Takes the
 * pack files (.md) if the folder has a pack.md, else its JSON files and the blueprint.ts beside
 * the folder, if there is one.
 */
export async function readGitHubFolder(folder: GitHubFolder, fetchImpl: typeof fetch = fetch): Promise<InputFile[]> {
  const api = `https://api.github.com/repos/${folder.owner}/${folder.repo}/contents/${folder.path}?ref=${encodeURIComponent(folder.ref)}`;
  const listing = await fetchImpl(api, { headers: { Accept: 'application/vnd.github+json' } });
  if (listing.status === 404) throw new FolderError('notFound');
  if (listing.status === 403 || listing.status === 429) throw new FolderError('rateLimited');
  if (!listing.ok) throw new FolderError('failed');
  const entries = contentsSchema.safeParse(await listing.json());
  if (!entries.success) throw new FolderError('notFound');
  const files = entries.data.filter((e) => e.type === 'file' && e.download_url);
  const isPack = files.some((e) => e.name === 'pack.md');
  const wanted = files.filter((e) => extension(e.name) === (isPack ? 'md' : 'json'));
  if (!wanted.length) throw new FolderError('empty');
  const blueprint = isPack ? undefined : readBlueprint(`https://raw.githubusercontent.com/${folder.owner}/${folder.repo}/${folder.ref}/${folder.path}/x`, fetchImpl);
  const downloaded = await Promise.all(
    wanted.map(async (e) => {
      const response = await fetchImpl(e.download_url!);
      if (!response.ok) throw new FolderError('failed');
      return { name: e.name, bytes: new Uint8Array(await response.arrayBuffer()) };
    }),
  );
  const titles = await blueprint;
  return titles ? [...downloaded, titles] : downloaded;
}

/**
 * The prep apps keep their exam blueprint in src/content/blueprint.ts, beside the folder of the
 * flashcard file at `fileUrl`. Missing is fine: the subtopics are then named by their ids.
 */
async function readBlueprint(fileUrl: string, fetchImpl: typeof fetch): Promise<InputFile | undefined> {
  const url = new URL('../blueprint.ts', fileUrl).href;
  try {
    const response = await fetchImpl(url);
    return response.ok ? { name: 'blueprint.ts', bytes: new Uint8Array(await response.arrayBuffer()) } : undefined;
  } catch {
    return undefined;
  }
}

/** The files behind a link (a GitHub folder, a GitHub file or any file the site lets us read) and a name for the pack. */
export async function loadUrl(link: string, fetchImpl: typeof fetch = fetch): Promise<{ files: InputFile[]; name: string }> {
  const folder = githubFolder(link);
  if (folder) {
    const name = folder.path.split('/').filter((p) => !['src', 'content', 'flashcards'].includes(p)).pop() ?? folder.repo;
    return { files: await readGitHubFolder(folder, fetchImpl), name };
  }
  const url = rawUrl(link);
  const response = await fetchImpl(url);
  if (!response.ok) throw new Error(String(response.status));
  const file = { name: url, bytes: new Uint8Array(await response.arrayBuffer()) };
  const blueprint = extension(url) === 'json' && url.startsWith('https://raw.githubusercontent.com/') ? await readBlueprint(url, fetchImpl) : undefined;
  return { files: blueprint ? [file, blueprint] : [file], name: url };
}

/** Prep-app JSON (and its blueprint): the files whose import depends on the grouping. */
export const isPrepImport = (files: readonly InputFile[]) => files.some((f) => extension(f.name) === 'json') && files.every((f) => ['json', 'ts'].includes(extension(f.name)));

/** Where a pack loaded from `url` came from, to store with it. */
export const importedFrom = (url: string, files: readonly InputFile[], grouping: PrepGrouping): ImportedFrom => ({
  url: url.trim(),
  ...(isPrepImport(files) ? { grouping } : {}),
});

/** The pack at a pack's source, imported again (for pulling changes). */
export async function importSource(source: ImportedFrom, title: string, fetchImpl: typeof fetch = fetch): Promise<ImportResult> {
  const { files } = await loadUrl(source.url, fetchImpl);
  return importFiles(files, title, source.grouping);
}

/** GitHub file pages can't be read from the browser; their raw.githubusercontent.com copies can. */
export function rawUrl(url: string): string {
  const m = /^https:\/\/github\.com\/([^/]+)\/([^/]+)\/(?:blob|raw)\/(.+)$/.exec(url.trim());
  return m ? `https://raw.githubusercontent.com/${m[1]}/${m[2]}/${m[3]}` : url.trim();
}

/** A name for the pack from a file name: "clf-c02_1.1.json" → "clf c02 1.1". */
export const titleFromName = (name: string) =>
  (name.split('/').pop() ?? name)
    .replace(/\?.*$/, '')
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[_-]+/g, ' ')
    .trim();
