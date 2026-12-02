import { stringify } from 'yaml';
import { z } from 'zod';
import type { SourceFile } from './contentType.ts';
import { ID_PATTERN } from './frontMatter.ts';
import { hash } from './hash.ts';
import type { Issue } from './issues.ts';
import type { DatasetRef } from './warmups/model.ts';
import { parseYaml } from './yaml.ts';

// Datasets for warmups: content/datasets/<id>/dataset.yml plus the data. A MySQL dump is
// converted to SQLite when the site is built (scripts/datasets.ts) and published as
// datasets/<id>.sqlite.gz; data files (CSV and other text) are zipped into datasets/<id>.zip,
// and Python warmups read them under /data/.

export const DATASETS_DIR = 'datasets';

export const datasetFileSchema = z.strictObject({
  title: z.string().trim().min(1),
  description: z.string().trim().min(1).optional(),
  /** Where the data comes from and under which licence. */
  source: z.string().trim().min(1).optional(),
  /** The MySQL dump in this folder. */
  dump: z.string().regex(/^[\w.-]+\.sql$/, 'must be the name of a .sql file in this folder').optional(),
  /** Or: data files in this folder (text only: the repository holds no binary data). */
  files: z.array(z.string().regex(/^[\w.-]+\.(csv|tsv|json|txt)$/, 'must be the name of a .csv, .tsv, .json or .txt file in this folder')).min(1).optional(),
});
export type DatasetFile = z.infer<typeof datasetFileSchema>;

/** Data files may be at most this big: GitHub refuses larger files, and students download all of it. */
export const MAX_DATA_BYTES = 50_000_000;

/** dataset.yml in the repository's style (one line per field, file names as a flow list). */
export function serializeDatasetFile(d: DatasetFile): string {
  const scalar = (v: string) => stringify(v, { lineWidth: 0 }).trimEnd();
  const lines = [`title: ${scalar(d.title)}`];
  if (d.description) lines.push(`description: ${scalar(d.description)}`);
  if (d.source) lines.push(`source: ${scalar(d.source)}`);
  if (d.dump) lines.push(`dump: ${scalar(d.dump)}`);
  if (d.files) lines.push(`files: [${d.files.map(scalar).join(', ')}]`);
  return `${lines.join('\n')}\n`;
}

export interface Dataset extends DatasetRef {
  description?: string;
  source?: string;
  /** Paths of the dump or the data files, relative to content/. */
  sources: string[];
}

/** Every dataset folder's dataset.yml, checked; the version is a hash of its files. */
export function parseDatasets(files: readonly SourceFile[], issues: Issue[]): Map<string, Dataset> {
  const datasets = new Map<string, Dataset>();
  const own = files.filter((f) => f.path.startsWith(`${DATASETS_DIR}/`));
  for (const yml of own.filter((f) => /^datasets\/[^/]+\/dataset\.yml$/.test(f.path))) {
    const id = yml.path.split('/')[1]!;
    if (!ID_PATTERN.test(id)) {
      issues.push({ severity: 'error', file: yml.path, message: `dataset folder "${id}" must be kebab-case` });
      continue;
    }
    const parsed = parseYaml(yml.text, datasetFileSchema, yml.path);
    issues.push(...parsed.issues);
    if (!parsed.data) continue;
    const { dump, files: dataFiles } = parsed.data;
    if (!dump === !dataFiles) {
      issues.push({ severity: 'error', file: yml.path, message: 'name either a MySQL dump (dump: x.sql) or data files (files: [x.csv])' });
      continue;
    }
    const names = dump ? [dump] : dataFiles!;
    const sources = names.map((name) => own.find((f) => f.path === `${DATASETS_DIR}/${id}/${name}`));
    const missing = names.filter((_, i) => !sources[i]);
    if (missing.length) {
      issues.push({ severity: 'error', file: yml.path, line: parsed.lineOf([dump ? 'dump' : 'files']), message: `${missing.join(', ')} not in the folder` });
      continue;
    }
    datasets.set(id, {
      id,
      title: parsed.data.title,
      ...(parsed.data.description ? { description: parsed.data.description } : {}),
      ...(parsed.data.source ? { source: parsed.data.source } : {}),
      file: `${DATASETS_DIR}/${id}.${dump ? 'sqlite.gz' : 'zip'}`,
      version: hash([yml.text, ...sources.map((f) => f!.text)].join('\n')),
      kind: dump ? 'sqlite' : 'files',
      ...(dataFiles ? { files: dataFiles } : {}),
      sources: sources.map((f) => f!.path),
    });
  }
  for (const f of own) {
    const id = f.path.split('/')[1];
    const used = [...datasets.values()].some((d) => d.sources.includes(f.path)) || f.path.endsWith('/dataset.yml');
    if (!used) issues.push({ severity: 'warning', file: f.path, message: id && datasets.has(id) ? 'ignored: not named in dataset.yml' : 'ignored: datasets are folders with a dataset.yml' });
  }
  return datasets;
}

export const datasetRef = ({ id, title, file, version, kind, files }: Dataset): DatasetRef => ({ id, title, file, version, kind, ...(files ? { files } : {}) });
