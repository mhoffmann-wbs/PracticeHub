import type { z } from 'zod';
import { LANGUAGES, type CommonFrontMatter } from './frontMatter.ts';
import type { Issue } from './issues.ts';
import { splitFrontMatter } from './markdown.ts';
import type { CatalogEntry } from './schema.ts';
import type { DatasetRef } from './warmups/model.ts';
import type { Vocabulary } from './vocab.ts';
import { parseYaml, type YamlPath } from './yaml.ts';

export interface SourceFile {
  /** Path relative to content/, with forward slashes. */
  path: string;
  text: string;
  /** Binary files (images) come as bytes, with empty text. */
  bytes?: Uint8Array;
}

export interface BuildContext {
  vocab: Vocabulary;
  /** Datasets in content/datasets/ that warmups may use, by id. */
  datasets: ReadonlyMap<string, DatasetRef>;
}

export interface BuiltItem {
  entry: CatalogEntry;
  /** Written to content/<type>/<id>.json. */
  item: unknown;
  /** More files next to it, by name suffix: { 'key': … } becomes content/<type>/<id>.key.json. */
  extra?: Record<string, unknown>;
  file: string;
  /** Line of the item's id, for duplicate-id reports. */
  idLine?: number;
  /** Binary files published as they are, by path relative to the published content/ folder. */
  assets?: Record<string, Uint8Array>;
}

/**
 * One kind of content (material, quiz, flashcard pack, ...). Each type owns a folder under
 * content/ and turns its files into catalog entries and item JSON. Register new types in
 * types/index.ts.
 */
export interface ContentTypeDef {
  type: string;
  /** Folder under content/. */
  dir: string;
  build(files: SourceFile[], ctx: BuildContext): { items: BuiltItem[]; issues: Issue[] };
  /** Adds missing ids to a file (`npm run content:ids`); returns undefined when nothing changed. */
  addIds?(text: string, path: string): string | undefined;
}

export interface ParsedItemFile<T> {
  data: T & { lang: (typeof LANGUAGES)[number] };
  body: string;
  bodyStartLine: number;
  lineOf: (path: YamlPath) => number;
}

/**
 * Reads a Markdown file's front matter with `schema`, fills in the default language and checks
 * courses and topics against the vocabulary. Returns undefined (with issues) when unusable.
 */
export function parseItemFile<T extends CommonFrontMatter>(
  file: SourceFile,
  schema: z.ZodType<T>,
  ctx: BuildContext,
  issues: Issue[],
): ParsedItemFile<T> | undefined {
  const split = splitFrontMatter(file.text);
  if (split.data === null) {
    issues.push({ severity: 'error', file: file.path, line: 1, message: 'missing front matter (a --- block with id, title, courses, ...)' });
    return undefined;
  }
  const result = parseYaml(split.data, schema, file.path, split.dataStartLine);
  issues.push(...result.issues);
  if (!result.data) return undefined;
  const data = result.data;

  const issuesBefore = issues.length;
  const courseIds = new Set(ctx.vocab.courses.map((c) => c.id));
  const topicIds = new Set(ctx.vocab.topics.map((t) => t.id));
  data.courses.forEach((course, i) => {
    if (!courseIds.has(course)) {
      issues.push({ severity: 'error', file: file.path, line: result.lineOf(['courses', i]), message: `unknown course "${course}" (see courses.yml)` });
    }
  });
  data.topics.forEach((topic, i) => {
    if (!topicIds.has(topic)) {
      issues.push({ severity: 'error', file: file.path, line: result.lineOf(['topics', i]), message: `unknown topic "${topic}" (add it to topics.yml)` });
    }
  });

  // Items with unknown tags stay out of the catalog (the dev server still runs; builds fail).
  if (issues.length > issuesBefore) return undefined;

  return {
    data: { ...data, lang: data.lang ?? ctx.vocab.site.defaultLanguage },
    body: split.body,
    bodyStartLine: split.bodyStartLine,
    lineOf: result.lineOf,
  };
}
