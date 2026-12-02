import { z } from 'zod';
import { parsePack } from '../../content/cards/parse';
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
 * files of a pack folder (with its pack.md); other formats one at a time.
 */
export function importFiles(files: readonly InputFile[], title: string, grouping: PrepGrouping = 'objective'): ImportResult {
  const kinds = new Set(files.map((f) => extension(f.name)));
  const fail = (message: string): ImportResult => ({ issues: [{ severity: 'error', file: files[0]?.name ?? '', message }] });
  if (!files.length) return fail('no file');
  if (kinds.size === 1 && kinds.has('json')) return importPrepJson(files.map((f) => ({ name: f.name, text: text(f) })), title, grouping);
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
 * pack files (.md) if the folder has a pack.md, else its JSON files.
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
  return Promise.all(
    wanted.map(async (e) => {
      const response = await fetchImpl(e.download_url!);
      if (!response.ok) throw new FolderError('failed');
      return { name: e.name, bytes: new Uint8Array(await response.arrayBuffer()) };
    }),
  );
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
