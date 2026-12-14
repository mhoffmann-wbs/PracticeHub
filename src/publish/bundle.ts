import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { z } from 'zod';
import type { FileChange, PublishRequest } from './github';

// Changes as a zip, for instructors who can't publish themselves: the files at their paths in the
// repository plus a manifest with the pull request's title and description, the files to delete
// and who prepared it. The repository's owner uploads it on the Publishing page, which opens the
// pull request; CI checks the content there as for any other.

export const MANIFEST = 'practicehub-publish.json';
export const MAX_BUNDLE_FILES = 200;
export const MAX_BUNDLE_BYTES = 20 * 1024 * 1024;

const pathSchema = z
  .string()
  .regex(/^content\/[^\\]+$/, 'only files in content/')
  .refine((p) => !p.split('/').some((part) => part === '' || part === '.' || part === '..'), 'invalid path');

const manifestSchema = z.strictObject({
  version: z.literal(1),
  title: z.string().min(1).max(256),
  body: z.string().max(60_000),
  branchHint: z.string().min(1).max(200),
  author: z.string().min(1).max(100),
  deletes: z.array(pathSchema).max(MAX_BUNDLE_FILES),
});
export type BundleManifest = z.infer<typeof manifestSchema>;

/** Text files are recognised by extension; everything else (images) stays bytes. */
const TEXT = /\.(md|ya?ml|json|csv|tsv|txt|sql)$/i;

export function bundleChanges(request: PublishRequest, author: string): Uint8Array {
  const manifest: BundleManifest = {
    version: 1,
    title: request.title,
    body: request.body,
    branchHint: request.branchHint,
    author,
    deletes: request.files.filter((f) => f.content === null && !f.bytes).map((f) => f.path),
  };
  const entries: Record<string, Uint8Array> = { [MANIFEST]: strToU8(JSON.stringify(manifest, null, 2)) };
  for (const f of request.files) {
    if (f.bytes) entries[f.path] = f.bytes;
    else if (f.content !== null) entries[f.path] = strToU8(f.content);
  }
  return zipSync(entries);
}

export class BundleError extends Error {}

/** The pull request a bundle describes, with its author; throws a BundleError when it isn't one. */
export function readBundle(bytes: Uint8Array): { request: PublishRequest; author: string } {
  if (bytes.byteLength > MAX_BUNDLE_BYTES) throw new BundleError('too large');
  let entries: Record<string, Uint8Array>;
  try {
    entries = unzipSync(bytes);
  } catch {
    throw new BundleError('not a zip file');
  }
  const raw = entries[MANIFEST];
  if (!raw) throw new BundleError(`no ${MANIFEST}`);
  let json: unknown;
  try {
    json = JSON.parse(strFromU8(raw));
  } catch {
    throw new BundleError(`${MANIFEST} is not JSON`);
  }
  const manifest = manifestSchema.safeParse(json);
  if (!manifest.success) throw new BundleError(`${MANIFEST}: ${manifest.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`);

  const paths = Object.keys(entries).filter((p) => p !== MANIFEST && !p.endsWith('/'));
  if (paths.length + manifest.data.deletes.length > MAX_BUNDLE_FILES) throw new BundleError('too many files');
  if (paths.length + manifest.data.deletes.length === 0) throw new BundleError('no changes');
  const total = paths.reduce((sum, p) => sum + entries[p]!.byteLength, 0);
  if (total > MAX_BUNDLE_BYTES) throw new BundleError('too large');
  for (const p of [...paths, ...manifest.data.deletes]) {
    if (!pathSchema.safeParse(p).success) throw new BundleError(`not allowed: ${p}`);
  }
  const overlap = manifest.data.deletes.find((p) => paths.includes(p));
  if (overlap) throw new BundleError(`both changed and deleted: ${overlap}`);

  const files: FileChange[] = [
    ...paths.sort().map((path): FileChange => (TEXT.test(path) ? { path, content: strFromU8(entries[path]!) } : { path, content: null, bytes: entries[path]! })),
    ...manifest.data.deletes.map((path): FileChange => ({ path, content: null })),
  ];
  const { title, body, branchHint, author } = manifest.data;
  return { request: { files, title, body, branchHint }, author };
}

/** A file name for the bundle's download. */
export const bundleFileName = (branchHint: string) => `practicehub-${branchHint.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'changes'}.zip`;

/** Saves the bundle in the browser. */
export function downloadBundle(bytes: Uint8Array, fileName: string) {
  const url = URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/zip' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: fileName });
  a.click();
  URL.revokeObjectURL(url);
}
