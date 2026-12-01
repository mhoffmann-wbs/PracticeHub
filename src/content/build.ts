import type { BuiltItem, SourceFile } from './contentType.ts';
import type { Issue } from './issues.ts';
import { catalogSchema, itemPath, type Catalog } from './schema.ts';
import { contentTypes } from './types/index.ts';
import { parseVocabulary, VOCAB_FILES } from './vocab.ts';

export interface BuildResult {
  /** Output files by path relative to the published content/ folder. */
  outputs: Map<string, string>;
  issues: Issue[];
  catalog?: Catalog;
}

// Files in content/ that aren't content items. instructors.yml is read by scripts/rules.ts.
const IGNORED = new Set(['README.md', 'instructors.yml']);

/**
 * Turns the files of content/ into catalog.json and one JSON file per item. Pure and Node-safe:
 * the CLI (scripts/content.ts) and the Vite plugin read the files and write the outputs.
 */
export function buildContent(files: readonly SourceFile[]): BuildResult {
  const byPath = new Map(files.map((f) => [f.path, f.text]));
  const { vocab, issues } = parseVocabulary({
    site: byPath.get(VOCAB_FILES.site),
    courses: byPath.get(VOCAB_FILES.courses),
    topics: byPath.get(VOCAB_FILES.topics),
  });

  const known = new Set<string>([...Object.values(VOCAB_FILES), ...IGNORED]);
  const built: BuiltItem[] = [];
  for (const def of contentTypes) {
    const own = files.filter((f) => f.path.startsWith(`${def.dir}/`));
    own.forEach((f) => known.add(f.path));
    if (!vocab) continue;
    const result = def.build(own, { vocab });
    issues.push(...result.issues);
    built.push(...result.items);
  }
  for (const f of files) {
    if (!known.has(f.path)) issues.push({ severity: 'warning', file: f.path, message: 'ignored: not part of any content type' });
  }

  const seen = new Map<string, string>();
  const unique = built.filter((b) => {
    const first = seen.get(b.entry.key);
    if (first) {
      issues.push({ severity: 'error', file: b.file, line: b.idLine, message: `duplicate id "${b.entry.id}" (also used in ${first})` });
      return false;
    }
    seen.set(b.entry.key, b.file);
    return true;
  });

  const outputs = new Map<string, string>();
  if (!vocab) return { outputs, issues };

  for (const b of unique) {
    outputs.set(itemPath(b.entry.type, b.entry.id), JSON.stringify(b.item));
    for (const [suffix, data] of Object.entries(b.extra ?? {})) outputs.set(itemPath(b.entry.type, `${b.entry.id}.${suffix}`), JSON.stringify(data));
  }
  const entries = unique.map((b) => b.entry).sort((a, b) => a.key.localeCompare(b.key));
  const catalog: Catalog = catalogSchema.parse({
    version: hash([...outputs.values(), JSON.stringify(entries), JSON.stringify(vocab)].join('\n')),
    defaultLanguage: vocab.site.defaultLanguage,
    courses: vocab.courses,
    topics: vocab.topics,
    entries,
  });
  outputs.set('catalog.json', JSON.stringify(catalog));
  return { outputs, issues, catalog };
}

/** FNV-1a, enough to tell builds apart (works in Node and the browser). */
function hash(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}
