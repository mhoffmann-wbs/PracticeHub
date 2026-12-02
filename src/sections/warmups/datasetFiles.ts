import { DATASETS_DIR, MAX_DATA_BYTES, type DatasetFile } from '../../content/datasets';
import { parseDelimited } from '../../content/importers/cards';
import { baseName, tablesToMySqlDump } from '../../content/importers/tables';
import { readWorkbook } from '../../content/importers/xlsx';
import { slugify } from '../../content/markdown';
import type { FileChange } from '../../publish/github';

// What the dataset editor uploads and publishes: files read as text (spreadsheets as one CSV per
// sheet), and the dataset folder they turn into.

export interface DataFile {
  name: string;
  text: string;
}

/** A dump is published as is; CSV files either as they are (Python) or as SQL tables. */
export type DataUse = 'dump' | 'files' | 'tables';

export interface Upload {
  files: DataFile[];
  /** Problems found while reading (binary files, unknown types). */
  issues: string[];
}

const extension = (name: string) => /\.([^.]+)$/.exec(name)?.[1]?.toLowerCase() ?? '';
export const isDelimited = (name: string) => ['csv', 'tsv'].includes(extension(name));
export const isDump = (name: string) => extension(name) === 'sql';

/** A name dataset.yml accepts: kebab-case and a lowercase extension. */
const fileName = (name: string, ext = extension(name)) => `${slugify(baseName(name)) || 'data'}.${ext}`;

/** Plain RFC 4180 CSV (unlike exports, no formula guard: the data must stay as it is). */
const csvCell = (c: string) => (/[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c);
const rowsToCsv = (rows: string[][]) => `${rows.map((cells) => cells.map(csvCell).join(',')).join('\n')}\n`;

/** The chosen files as text: .sql, .csv, .tsv, .json and .txt as they are, every sheet of an .xlsx as a CSV file. */
export async function readUploads(chosen: readonly File[]): Promise<Upload> {
  const files: DataFile[] = [];
  const issues: string[] = [];
  for (const file of chosen) {
    const ext = extension(file.name);
    if (ext === 'xlsx') {
      const sheets = Object.entries(await readWorkbook(await file.arrayBuffer()))
        .map(([sheet, rows]) => [sheet, rows.filter((r) => r.some((c) => c.trim()))] as const)
        .filter(([, rows]) => rows.length);
      for (const [sheet, rows] of sheets) files.push({ name: sheets.length > 1 ? fileName(`${baseName(file.name)}-${sheet}`, 'csv') : fileName(file.name, 'csv'), text: rowsToCsv(rows) });
    } else if (['sql', 'csv', 'tsv', 'json', 'txt'].includes(ext)) {
      const text = (await file.text()).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
      if (text.includes('\0')) issues.push(file.name);
      else files.push({ name: fileName(file.name), text });
    } else issues.push(file.name);
  }
  // Two files with the same name: the later one gets a number.
  const taken = new Set<string>();
  for (const f of files) {
    const [, base, ext] = /^(.*)\.([^.]+)$/.exec(f.name)!;
    for (let n = 2; taken.has(f.name); n++) f.name = `${base}-${n}.${ext}`;
    taken.add(f.name);
  }
  return { files, issues };
}

/** The data as SQL tables: a MySQL dump generated from the CSV files. */
export const tablesFrom = (files: readonly DataFile[]) => tablesToMySqlDump(files.map((f) => ({ source: f.name, rows: parseDelimited(f.text) })));

/** The data files of a dataset as uploaded and used: what goes into its folder. */
export function dataFiles(id: string, files: readonly DataFile[], use: DataUse): DataFile[] {
  if (use === 'tables') return [{ name: `${id}.sql`, text: tablesFrom(files).dump }];
  return use === 'dump' ? files.slice(0, 1) : [...files];
}

export const sizeOf = (text: string) => new TextEncoder().encode(text).length;
export const tooBig = (f: DataFile) => sizeOf(f.text) > MAX_DATA_BYTES;

/** The names dataset.yml gives the data: the dump, or the files. */
export const sourcesOf = (yml: DatasetFile) => (yml.dump ? [yml.dump] : (yml.files ?? []));

/** The pull request's file changes: dataset.yml, new data, and old data no longer named. */
export function folderChanges(id: string, yml: string, data: readonly DataFile[] | undefined, before: DatasetFile | undefined): FileChange[] {
  const dir = `content/${DATASETS_DIR}/${id}`;
  const changes: FileChange[] = [{ path: `${dir}/dataset.yml`, content: yml }];
  if (!data) return changes;
  changes.push(...data.map((f) => ({ path: `${dir}/${f.name}`, content: f.text })));
  const kept = new Set(data.map((f) => f.name));
  for (const name of before ? sourcesOf(before) : []) if (!kept.has(name)) changes.push({ path: `${dir}/${name}`, content: null });
  return changes;
}

/** Human-readable size. */
export const formatBytes = (bytes: number, locale: string) =>
  bytes >= 1e6 ? `${(bytes / 1e6).toLocaleString(locale, { maximumFractionDigits: 1 })} MB` : `${Math.max(1, Math.round(bytes / 1e3)).toLocaleString(locale)} KB`;
