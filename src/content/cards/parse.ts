import type { z } from 'zod';
import type { SourceFile } from '../contentType.ts';
import type { Issue } from '../issues.ts';
import { eachLine, splitFrontMatter, splitSections } from '../markdown.ts';
import { parseYaml, type YamlPath } from '../yaml.ts';
import { IMAGES_DIR, isImagePath } from '../images.ts';
import { packDraftFrontMatterSchema, packFrontMatterSchema, subtopicFrontMatterSchema, type Card, type Pack, type PackMeta, type Subtopic } from './model.ts';

// Pack folder → Pack (format: content/README.md, "Flashcard packs"). serialize.ts is the inverse.

export interface ParsedPack {
  pack?: Pack;
  issues: Issue[];
  /** Line of a front matter value in pack.md. */
  lineOf?: (path: YamlPath) => number;
}

/**
 * Parses the files of one pack folder. `dir` is the folder's path as used in the files' paths
 * ("flashcards/aws-basics", or "" for a pack outside the repo). With `draft`, courses may be
 * missing and the folder may be named differently (students' own packs, imports, zips).
 */
export function parsePack(files: readonly SourceFile[], dir: string, { draft = false } = {}): ParsedPack {
  const issues: Issue[] = [];
  const at = (name: string) => (dir ? `${dir}/${name}` : name);
  const packPath = at('pack.md');
  const packFile = files.find((f) => f.path === packPath);
  if (!packFile) return { issues: [{ severity: 'error', file: packPath, message: 'missing pack.md (front matter with id, title, courses and subtopics)' }] };

  const split = splitFrontMatter(packFile.text);
  if (split.data === null) return { issues: [{ severity: 'error', file: packPath, line: 1, message: 'missing front matter (a --- block with id, title, courses, subtopics)' }] };
  const schema: z.ZodType<PackMeta> = draft ? (packDraftFrontMatterSchema as z.ZodType<PackMeta>) : packFrontMatterSchema;
  const fm = parseYaml(split.data, schema, packPath, split.dataStartLine);
  issues.push(...fm.issues);
  if (!fm.data) return { issues, lineOf: fm.lineOf };
  const meta = fm.data;

  const folder = dir.split('/').pop();
  if (dir && !draft && folder !== meta.id) issues.push({ severity: 'error', file: packPath, line: fm.lineOf(['id']), message: `id "${meta.id}" must match the folder name "${folder}"` });

  const seenSubtopics = new Set<string>();
  const seenCards = new Map<string, string>();
  const subtopics: Subtopic[] = [];
  meta.subtopics.forEach((ref, i) => {
    if (seenSubtopics.has(ref.id)) {
      issues.push({ severity: 'error', file: packPath, line: fm.lineOf(['subtopics', i, 'id']), message: `subtopic "${ref.id}" is listed twice` });
      return;
    }
    seenSubtopics.add(ref.id);
    const path = at(`${ref.id}.md`);
    const file = files.find((f) => f.path === path);
    if (!file) {
      issues.push({ severity: 'error', file: packPath, line: fm.lineOf(['subtopics', i, 'id']), message: `subtopic "${ref.id}" has no file ${ref.id}.md` });
      return;
    }
    const parsed = parseSubtopic(file, issues);
    if (!parsed) return;
    for (const card of parsed.cards) {
      const other = seenCards.get(card.id);
      if (other) issues.push({ severity: 'error', file: path, line: card.line, message: `card id "${card.id}" is also used in ${other}` });
      else seenCards.set(card.id, path);
    }
    subtopics.push({ ...ref, ...(parsed.topics ? { topics: parsed.topics } : {}), cards: parsed.cards.map(({ id, front, back }) => ({ id, front, back })) });
  });

  for (const f of files) {
    if (f.path === packPath || (dir && !f.path.startsWith(`${dir}/`))) continue;
    const name = dir ? f.path.slice(dir.length + 1) : f.path;
    if (name.endsWith('.md') && !name.includes('/') && !seenSubtopics.has(name.slice(0, -3))) {
      issues.push({ severity: 'warning', file: f.path, message: 'ignored: not listed in the subtopics of pack.md' });
    } else if (!name.endsWith('.md') && !(name.startsWith(`${IMAGES_DIR}/`) && isImagePath(name))) {
      issues.push({ severity: 'warning', file: f.path, message: 'ignored: packs contain Markdown files and images in images/' });
    }
  }

  if (issues.some((i) => i.severity === 'error')) return { issues, lineOf: fm.lineOf };
  return { pack: { meta, intro: split.body.trim(), subtopics }, issues, lineOf: fm.lineOf };
}

/** One subtopic file: optional front matter, then one card per `##` heading. */
function parseSubtopic(file: SourceFile, issues: Issue[]): { cards: (Card & { line: number })[]; topics?: string[] } | undefined {
  const split = splitFrontMatter(file.text);
  let topics: string[] | undefined;
  if (split.data !== null) {
    const fm = parseYaml(split.data, subtopicFrontMatterSchema, file.path, split.dataStartLine);
    issues.push(...fm.issues);
    if (!fm.data) return undefined;
    topics = fm.data.topics;
  }
  const { intro, sections } = splitSections(split.body, split.bodyStartLine);
  if (intro.trim()) issues.push({ severity: 'warning', file: file.path, line: split.bodyStartLine, message: 'ignored: text before the first card (cards start with "## ")' });

  const cards: (Card & { line: number })[] = [];
  const before = issues.length;
  for (const section of sections) {
    if (!section.id) {
      issues.push({ severity: 'error', file: file.path, line: section.line, message: 'card without an id: add {#c-…} to the heading (npm run content:ids does it)' });
      continue;
    }
    let front = section.text;
    let back = section.body.trim();
    if (!front) {
      // No heading text: the front is the body up to a line "???".
      const parts = splitAtQuestionMarks(section.body);
      if (!parts) {
        issues.push({ severity: 'error', file: file.path, line: section.line, message: 'card with an empty heading needs a line "???" between front and back' });
        continue;
      }
      [front, back] = parts;
    }
    if (!back) {
      issues.push({ severity: 'error', file: file.path, line: section.line, message: `card ${section.id} has no back` });
      continue;
    }
    cards.push({ id: section.id, front, back, line: section.line });
  }
  if (issues.length > before && issues.slice(before).some((i) => i.severity === 'error')) return undefined;
  return { cards, topics };
}

function splitAtQuestionMarks(body: string): [string, string] | undefined {
  const lines = body.split('\n');
  let at = -1;
  eachLine(body, (line, index, kind) => {
    if (at === -1 && kind === 'text' && line.trim() === '???') at = index;
  });
  if (at === -1) return undefined;
  return [lines.slice(0, at).join('\n').trim(), lines.slice(at + 1).join('\n').trim()];
}
