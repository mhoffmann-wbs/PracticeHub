import { unzipSync, zipSync } from 'fflate';
import { MAX_ZIP_BYTES, type FileMeta } from './taskModel';

// The files of one submission round (or a task's starter file) travel as one zip in one
// Firestore document (taskModel.MAX_ZIP_BYTES). No Firebase here.

export interface NamedFile {
  name: string;
  bytes: Uint8Array;
}

export class TooLargeError extends Error {
  constructor(readonly bytes: number) {
    super('too large');
  }
}

/** Zips the files at the highest compression; throws TooLargeError above `limit` (one Firestore document). */
export function zipFiles(files: readonly NamedFile[], limit = MAX_ZIP_BYTES): Uint8Array {
  const zipped = zipSync(Object.fromEntries(files.map((f) => [f.name, [f.bytes, { level: 9 }] as const])));
  if (zipped.length > limit) throw new TooLargeError(zipped.length);
  return zipped;
}

export function unzipFiles(zip: Uint8Array): NamedFile[] {
  return Object.entries(unzipSync(zip)).map(([name, bytes]) => ({ name, bytes }));
}

export const metaOf = (files: readonly NamedFile[]): FileMeta[] => files.map((f) => ({ name: f.name, size: f.bytes.length }));

/** A file name that is safe as a zip entry and in a download: no folders, no control characters. */
export function cleanFileName(name: string): string {
  // eslint-disable-next-line no-control-regex
  return name.replace(/^.*[\\/]/, '').replace(/[\u0000-\u001f]/g, '').slice(-100) || 'file';
}
