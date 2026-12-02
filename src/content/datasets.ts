import { z } from 'zod';
import type { SourceFile } from './contentType.ts';
import { hash } from './hash.ts';
import type { Issue } from './issues.ts';
import type { DatasetRef } from './warmups/model.ts';
import { parseYaml } from './yaml.ts';

// Datasets for warmups: content/datasets/<id>/dataset.yml plus the data. A MySQL dump is
// converted to SQLite when the site is built (scripts/datasets.ts) and published as
// datasets/<id>.sqlite.gz.

export const DATASETS_DIR = 'datasets';

export const datasetFileSchema = z.strictObject({
  title: z.string().trim().min(1),
  description: z.string().trim().min(1).optional(),
  /** Where the data comes from and under which licence. */
  source: z.string().trim().min(1).optional(),
  /** The MySQL dump in this folder. */
  dump: z.string().regex(/^[\w.-]+\.sql$/, 'must be the name of a .sql file in this folder'),
});
export type DatasetFile = z.infer<typeof datasetFileSchema>;

export interface Dataset extends DatasetRef {
  description?: string;
  source?: string;
  /** Path of the dump, relative to content/. */
  dumpPath: string;
}

/** Every dataset folder's dataset.yml, checked; the version is a hash of its files. */
export function parseDatasets(files: readonly SourceFile[], issues: Issue[]): Map<string, Dataset> {
  const datasets = new Map<string, Dataset>();
  const own = files.filter((f) => f.path.startsWith(`${DATASETS_DIR}/`));
  for (const yml of own.filter((f) => /^datasets\/[^/]+\/dataset\.yml$/.test(f.path))) {
    const id = yml.path.split('/')[1]!;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
      issues.push({ severity: 'error', file: yml.path, message: `dataset folder "${id}" must be kebab-case` });
      continue;
    }
    const parsed = parseYaml(yml.text, datasetFileSchema, yml.path);
    issues.push(...parsed.issues);
    if (!parsed.data) continue;
    const dumpPath = `${DATASETS_DIR}/${id}/${parsed.data.dump}`;
    const dump = own.find((f) => f.path === dumpPath);
    if (!dump) {
      issues.push({ severity: 'error', file: yml.path, line: parsed.lineOf(['dump']), message: `${parsed.data.dump} is not in the folder` });
      continue;
    }
    datasets.set(id, {
      id,
      title: parsed.data.title,
      ...(parsed.data.description ? { description: parsed.data.description } : {}),
      ...(parsed.data.source ? { source: parsed.data.source } : {}),
      file: `${DATASETS_DIR}/${id}.sqlite.gz`,
      version: hash(`${yml.text}\n${dump.text}`),
      dumpPath,
    });
  }
  for (const f of own) {
    const id = f.path.split('/')[1];
    const used = [...datasets.values()].some((d) => d.dumpPath === f.path) || f.path.endsWith('/dataset.yml');
    if (!used) issues.push({ severity: 'warning', file: f.path, message: id && datasets.has(id) ? 'ignored: not the dump named in dataset.yml' : 'ignored: datasets are folders with a dataset.yml' });
  }
  return datasets;
}

export const datasetRef = ({ id, title, file, version }: Dataset): DatasetRef => ({ id, title, file, version });
