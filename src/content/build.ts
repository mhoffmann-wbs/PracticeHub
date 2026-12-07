import { BADGES_FILE, parseBadges } from './badges.ts';
import type { BuiltItem, SourceFile } from './contentType.ts';
import { datasetRef, DATASETS_DIR, parseDatasets } from './datasets.ts';
import { DELETED_FILE, parseDeleted } from './deleted.ts';
import { hash } from './hash.ts';
import type { Issue } from './issues.ts';
import { catalogSchema, itemPath, type Catalog } from './schema.ts';
import { translationIssues } from './translations.ts';
import { contentTypes } from './types/index.ts';
import { parseVocabulary, VOCAB_FILES } from './vocab.ts';

export interface BuildResult {
  /** Output files by path relative to the published content/ folder. */
  outputs: Map<string, string>;
  /** Binary files (pack images), by path relative to the published content/ folder. */
  assets: Map<string, Uint8Array>;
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
    sets: byPath.get(VOCAB_FILES.sets),
  });

  const badges = parseBadges(byPath.get(BADGES_FILE), vocab);
  issues.push(...badges.issues);
  const deleted = parseDeleted(byPath.get(DELETED_FILE));
  issues.push(...deleted.issues);
  const deletedKeys = new Set(deleted.entries.map((e) => e.key));

  const known = new Set<string>([...Object.values(VOCAB_FILES), BADGES_FILE, DELETED_FILE, ...IGNORED]);
  files.filter((f) => f.path.startsWith(`${DATASETS_DIR}/`)).forEach((f) => known.add(f.path));
  const datasets = new Map([...parseDatasets(files, issues)].map(([id, d]) => [id, datasetRef(d)]));
  const built: BuiltItem[] = [];
  for (const def of contentTypes) {
    const own = files.filter((f) => f.path.startsWith(`${def.dir}/`));
    own.forEach((f) => known.add(f.path));
    if (!vocab) continue;
    const result = def.build(own, { vocab, datasets });
    issues.push(...result.issues);
    built.push(...result.items);
  }
  for (const { id, rule } of badges.badges) {
    if (rule.type === 'series' && rule.series && !built.some((b) => b.entry.series === rule.series)) {
      issues.push({ severity: 'warning', file: BADGES_FILE, message: `badge "${id}": no items in series "${rule.series}"` });
    }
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
    // The app cleans up a deleted item's progress and reports; a new item with its id would lose its own.
    if (deletedKeys.has(b.entry.key)) {
      issues.push({ severity: 'error', file: b.file, line: b.idLine, message: `id "${b.entry.id}" belonged to a deleted item (${DELETED_FILE}); choose another id` });
      return false;
    }
    return true;
  });

  issues.push(...translationIssues(unique.map((b) => ({ entry: b.entry, file: b.file }))));

  const outputs = new Map<string, string>();
  const assets = new Map<string, Uint8Array>();
  if (!vocab) return { outputs, assets, issues };

  for (const b of unique) {
    outputs.set(itemPath(b.entry.type, b.entry.id), JSON.stringify(b.item));
    for (const [path, bytes] of Object.entries(b.assets ?? {})) assets.set(path, bytes);
    for (const [suffix, data] of Object.entries(b.extra ?? {})) outputs.set(itemPath(b.entry.type, `${b.entry.id}.${suffix}`), JSON.stringify(data));
  }
  const entries = unique.map((b) => b.entry).sort((a, b) => a.key.localeCompare(b.key));
  const catalog: Catalog = catalogSchema.parse({
    version: hash([...outputs.values(), JSON.stringify(entries), JSON.stringify(vocab), JSON.stringify([...datasets.values()]), JSON.stringify(badges.badges), [...deletedKeys].join()].join('\n')),
    defaultLanguage: vocab.site.defaultLanguage,
    courses: vocab.courses,
    topics: vocab.topics,
    sets: vocab.sets,
    datasets: [...datasets.values()],
    badges: badges.badges,
    deleted: [...deletedKeys].sort(),
    entries,
  });
  outputs.set('catalog.json', JSON.stringify(catalog));
  return { outputs, assets, issues, catalog };
}

