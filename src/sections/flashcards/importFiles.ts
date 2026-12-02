import { importDelimited, importHtmlDeck, importPrepJson, packFromZip, type ImportResult } from '../../content/importers/cards';

// Picks the importer for uploaded or downloaded files by their names (docs/plan/09-flashcards.md).

export interface InputFile {
  name: string;
  bytes: Uint8Array;
}

const text = (f: InputFile) => new TextDecoder().decode(f.bytes).replace(/\r\n?/g, '\n');
const extension = (name: string) => /\.([a-z0-9]+)$/i.exec(name.split('?')[0] ?? '')?.[1]?.toLowerCase() ?? '';

/** The format of a file; several prep-app JSON files can go into one pack, other formats one at a time. */
export function importFiles(files: readonly InputFile[], title: string): ImportResult {
  const kinds = new Set(files.map((f) => extension(f.name)));
  const fail = (message: string): ImportResult => ({ issues: [{ severity: 'error', file: files[0]?.name ?? '', message }] });
  if (!files.length) return fail('no file');
  if (kinds.size === 1 && kinds.has('json')) return importPrepJson(files.map((f) => ({ name: f.name, text: text(f) })), title);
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
