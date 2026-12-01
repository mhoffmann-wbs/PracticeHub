import { stringify } from 'yaml';
import type { Issue } from '../issues.ts';
import { splitFrontMatter } from '../markdown.ts';
import { parseYaml } from '../yaml.ts';
import { materialFrontMatterSchema } from './material.ts';
import type { z } from 'zod';

// A material page as the editor sees it: front matter fields and the Markdown body.

export type MaterialMeta = z.infer<typeof materialFrontMatterSchema>;

export function parseMaterialSource(text: string, file = 'material.md'): { meta?: MaterialMeta; body: string; issues: Issue[] } {
  const split = splitFrontMatter(text);
  if (split.data === null) return { body: text, issues: [{ severity: 'error', file, line: 1, message: 'missing front matter' }] };
  const fm = parseYaml(split.data, materialFrontMatterSchema, file, split.dataStartLine);
  return { meta: fm.data, body: split.body.replace(/^\n+/, ''), issues: fm.issues };
}

// lineWidth 0: never fold long strings over several lines (the front matter is written line by line).
const scalar = (value: unknown) => stringify(value, { lineWidth: 0 }).trimEnd();
const list = (values: readonly unknown[]) => `[${values.map(scalar).join(', ')}]`;

export function serializeMaterial(meta: MaterialMeta, body: string): string {
  const lines = [`id: ${scalar(meta.id)}`, `title: ${scalar(meta.title)}`];
  if (meta.description) lines.push(`description: ${scalar(meta.description)}`);
  lines.push(`courses: ${list(meta.courses)}`, `topics: ${list(meta.topics)}`);
  if (meta.lang) lines.push(`lang: ${meta.lang}`);
  if (meta.visibility !== 'public') lines.push(`visibility: ${meta.visibility}`);
  if (meta.pinned) lines.push('pinned: true');
  if (meta.order !== undefined) lines.push(`order: ${meta.order}`);
  if (meta.authors.length) lines.push(`authors: ${list(meta.authors)}`);
  return `---\n${lines.join('\n')}\n---\n\n${body.trim()}\n`;
}
