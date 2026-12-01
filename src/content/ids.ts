import { splitFrontMatter, slugify } from './markdown.ts';

/**
 * Adds `id: <slug of the file name>` to front matter that has none. Returns the new text, or
 * undefined when nothing changed. Used by `npm run content:ids`; ids are never changed once set.
 */
export function addMissingFrontMatterId(text: string, filePath: string): string | undefined {
  const split = splitFrontMatter(text);
  if (split.data === null || /^id\s*:/m.test(split.data)) return undefined;
  const name = filePath.split('/').pop()?.replace(/\.md$/, '') ?? '';
  const id = slugify(name);
  if (!id) return undefined;
  const lines = text.split('\n');
  lines.splice(1, 0, `id: ${id}`);
  return lines.join('\n');
}
