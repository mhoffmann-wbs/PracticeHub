import { strToU8, zipSync } from 'fflate';
import { z } from 'zod';
import { DATASETS_DIR, serializeDatasetFile } from '../../content/datasets';
import type { DatasetRef } from '../../content/warmups/model';
import { readStored, writeStored } from '../../lib/storage';
import type { FileChange } from '../../publish/github';
import { provideDataset } from '../../runners';

// A new dataset an unpublished warmup brings along (data the importer downloaded or the instructor
// uploaded for the URLs a notebook reads): its files go into the warmup's pull request, the
// preview loads them from memory, and drafts keep them in the browser (ph.draftData) while they fit.

export const pendingDatasetSchema = z.object({
  id: z.string(),
  title: z.string(),
  /** Where the data came from (the URLs), for dataset.yml. */
  source: z.string().optional(),
  files: z.array(z.object({ name: z.string(), text: z.string() })).min(1),
});
export type PendingDataset = z.infer<typeof pendingDatasetSchema>;

/** Drafts keep their data only up to this size: browsers give a site about 5 MB of storage. */
const KEEP_BYTES = 2_000_000;
const DATA_KEY = 'draftData';
const dataSchema = z.record(z.string(), pendingDatasetSchema);

/** Whether a draft can keep the data in the browser's storage. */
export const fitsInDraft = (data: PendingDataset) => data.files.reduce((n, f) => n + f.text.length, 0) <= KEEP_BYTES;
/** This tab's data, also what is too big to store: the importer hands it to the editor this way. */
const memory = new Map<string, PendingDataset | undefined>();

export const readDraftData = (draftKey: string): PendingDataset | undefined => (memory.has(draftKey) ? memory.get(draftKey) : readStored(DATA_KEY, dataSchema)?.[draftKey]);

/** Keeps the data with the draft; false when it is too big for the browser's storage (it then lasts as long as the tab). */
export function saveDraftData(draftKey: string, data: PendingDataset | undefined): boolean {
  memory.set(draftKey, data);
  const all = { ...(readStored(DATA_KEY, dataSchema) ?? {}) };
  delete all[draftKey];
  const fits = !data || fitsInDraft(data);
  if (data && fits) all[draftKey] = data;
  writeStored(DATA_KEY, all);
  return fits;
}

/** The files of the dataset's folder, as the dataset editor writes them. */
export function pendingFiles(data: PendingDataset): FileChange[] {
  const dir = `content/${DATASETS_DIR}/${data.id}`;
  const yml = serializeDatasetFile({ title: data.title, ...(data.source ? { source: data.source } : {}), files: data.files.map((f) => f.name) });
  return [{ path: `${dir}/dataset.yml`, content: yml }, ...data.files.map((f) => ({ path: `${dir}/${f.name}`, content: f.text }))];
}

/** A cheap fingerprint, so a changed file gets a new version (and the runner loads it again). */
const fingerprint = (data: PendingDataset) => {
  let h = 0;
  for (const f of data.files) for (let i = 0; i < f.text.length; i += 97) h = (h * 31 + f.text.charCodeAt(i) + f.text.length) | 0;
  return (h >>> 0).toString(36);
};

const refs = new Map<string, DatasetRef>();

/** The dataset as the warmup will see it once published; the preview's runner gets the files from memory. */
export function pendingRef(data: PendingDataset): DatasetRef {
  const version = `draft-${fingerprint(data)}`;
  const cacheKey = `${data.id}@${version}:${data.title}:${data.files.map((f) => f.name).join()}`;
  const known = refs.get(cacheKey);
  if (known) return known;
  const ref: DatasetRef = { id: data.id, title: data.title, file: `${DATASETS_DIR}/${data.id}.zip`, version, kind: 'files', files: data.files.map((f) => f.name) };
  provideDataset(ref, zipSync(Object.fromEntries(data.files.map((f) => [f.name, strToU8(f.text)]))));
  refs.set(cacheKey, ref);
  return ref;
}

/** Saves files in the browser: one as it is, several as a zip of their paths. */
export function downloadFiles(name: string, files: readonly { path: string; content: string }[]) {
  const single = files.length === 1 ? files[0]! : undefined;
  const blob = single
    ? new Blob([single.content], { type: 'text/markdown' })
    : new Blob([zipSync(Object.fromEntries(files.map((f) => [f.path, strToU8(f.content)]))) as Uint8Array<ArrayBuffer>], { type: 'application/zip' });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: single ? single.path.replace(/^.*\//, '') : `${name}.zip` });
  a.click();
  URL.revokeObjectURL(url);
}
