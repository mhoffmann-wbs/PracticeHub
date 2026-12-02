import { stringify } from 'yaml';
import type { SourceFile } from '../contentType.ts';
import { eachLine } from '../markdown.ts';
import { DEFAULT_NEW_PER_DAY, type Card, type Pack, type PackMeta, type Subtopic } from './model.ts';

// Pack → files, the inverse of parse.ts (parsePack(serializePack(p)) gives p back). Used by the
// editor, the importers and pack downloads, so they all produce the repo format.

// lineWidth 0: never fold long strings over several lines (the front matter is written line by line).
const scalar = (value: unknown) => stringify(value, { lineWidth: 0 }).trimEnd();
const list = (values: readonly unknown[]) => `[${values.map(scalar).join(', ')}]`;

function packFrontMatter(meta: PackMeta): string {
  const lines = [`id: ${scalar(meta.id)}`, `title: ${scalar(meta.title)}`];
  if (meta.description) lines.push(`description: ${scalar(meta.description)}`);
  lines.push(`courses: ${list(meta.courses)}`, `topics: ${list(meta.topics)}`);
  if (meta.lang) lines.push(`lang: ${meta.lang}`);
  if (meta.visibility !== 'public') lines.push(`visibility: ${meta.visibility}`);
  if (meta.authors.length) lines.push(`authors: ${list(meta.authors)}`);
  if (meta.newPerDay !== DEFAULT_NEW_PER_DAY) lines.push(`newPerDay: ${meta.newPerDay}`);
  if (meta.importedFrom) lines.push(`importedFrom: ${stringify(meta.importedFrom, { collectionStyle: 'flow', lineWidth: 0 }).trimEnd()}`);
  lines.push('subtopics:');
  // One line per subtopic; the library quotes what a flow mapping needs (commas, braces).
  for (const s of meta.subtopics) lines.push(`  - ${stringify({ id: s.id, title: s.title, ...(s.group ? { group: s.group } : {}) }, { collectionStyle: 'flow', lineWidth: 0 }).trimEnd()}`);
  return `---\n${lines.join('\n')}\n---\n`;
}

/** `##` headings inside a card would start a new card: they become `###`. */
function demoteHeadings(markdown: string): string {
  const lines = markdown.split('\n');
  eachLine(markdown, (line, index, kind) => {
    if (kind === 'text' && /^#{1,2}(\s|$)/.test(line)) lines[index] = line.replace(/^#{1,2}/, '###');
  });
  return lines.join('\n');
}

function card(c: Card): string {
  const front = c.front.trim();
  const back = demoteHeadings(c.back.trim());
  // Short one-line fronts go into the heading; anything else above a "???" line.
  const inHeading = !front.includes('\n') && !/\{[^{}]*\}\s*$/.test(front) && !/^#/.test(front) && front.length <= 300;
  return inHeading ? `## ${front} {#${c.id}}\n\n${back}` : `## {#${c.id}}\n\n${demoteHeadings(front)}\n???\n${back}`;
}

export function serializeSubtopic(s: Subtopic): string {
  const head = s.topics ? `---\ntopics: ${list(s.topics)}\n---\n\n` : '';
  return `${head}${s.cards.map(card).join('\n\n')}\n`;
}

/** The pack's files, with paths relative to the pack folder (pack.md, <subtopic>.md). */
export function serializePack(pack: Pack): SourceFile[] {
  const meta: PackMeta = { ...pack.meta, subtopics: pack.subtopics.map(({ id, title, group }) => ({ id, title, ...(group ? { group } : {}) })) };
  const intro = pack.intro.trim();
  return [
    { path: 'pack.md', text: `${packFrontMatter(meta)}${intro ? `\n${intro}\n` : ''}` },
    ...pack.subtopics.map((s) => ({ path: `${s.id}.md`, text: serializeSubtopic(s) })),
  ];
}
