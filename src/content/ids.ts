import { eachLine, parseHeadingAttrs, splitFrontMatter, slugify } from './markdown.ts';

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

/**
 * Adds `#q-xxxx` ids to "## " headings that have none (outside code fences), so questions, cards
 * and tasks keep a stable id. Returns the new text, or undefined when nothing changed.
 */
export function addMissingHeadingIds(text: string, newId: (taken: ReadonlySet<string>) => string): string | undefined {
  const lines = text.split('\n');
  const split = splitFrontMatter(text);
  const offset = split.bodyStartLine - 1;
  const headings: number[] = [];
  const taken = new Set<string>();
  eachLine(split.body, (line, index, kind) => {
    if (kind !== 'text' || !/^##(\s|$)/.test(line)) return;
    const attrs = parseHeadingAttrs(line.replace(/^##\s*/, ''));
    if (attrs.id) taken.add(attrs.id);
    else headings.push(offset + index);
  });
  if (!headings.length) return undefined;
  for (const i of headings) {
    const line = lines[i] ?? '';
    const id = newId(taken);
    taken.add(id);
    lines[i] = /\{[^{}]*\}\s*$/.test(line)
      ? line.replace(/\{([^{}]*)\}\s*$/, (_, inner: string) => `{#${id} ${inner.trim()}}`)
      : line.trim() === '##'
        ? `## {#${id}}`
        : `${line.trimEnd()} {#${id}}`;
  }
  return lines.join('\n');
}
