import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import type { SourceFile } from '../src/content/contentType.ts';

/** All files under `dir` (dotfiles skipped), with paths relative to it and Unix line endings. */
export function readContentFiles(dir: string): SourceFile[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
    .map((entry) => {
      const full = join(entry.parentPath, entry.name);
      return { path: relative(dir, full).split(sep).join('/'), text: readFileSync(full, 'utf8').replace(/\r\n?/g, '\n') };
    })
    .sort((a, b) => a.path.localeCompare(b.path));
}
