import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { isImagePath } from '../src/content/cards/images.ts';
import type { SourceFile } from '../src/content/contentType.ts';

/** All files under `dir` (dotfiles skipped), with paths relative to it and Unix line endings; images as bytes. */
export function readContentFiles(dir: string): SourceFile[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
    .map((entry) => {
      const full = join(entry.parentPath, entry.name);
      const path = relative(dir, full).split(sep).join('/');
      if (isImagePath(path)) return { path, text: '', bytes: new Uint8Array(readFileSync(full)) };
      return { path, text: readFileSync(full, 'utf8').replace(/\r\n?/g, '\n') };
    })
    .sort((a, b) => a.path.localeCompare(b.path));
}
