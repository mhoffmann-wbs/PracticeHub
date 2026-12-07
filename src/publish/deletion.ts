import { DELETED_FILE, deletedYamlAppend, parseDeleted } from '../content/deleted';
import { quizImagesDir } from '../content/quiz/images';
import type { Catalog, CatalogEntry } from '../content/schema';
import type { FileChange, GitHub } from './github';

// Deleting an item from the library (docs/plan/41-deleting-content.md): one pull request removes
// its files and lists it in content/deleted.yml; once merged, the app cleans up what Firestore and
// browsers keep about it (src/data/contentCleanup.ts).

export interface DeletionPlan {
  /** The item and, for an original, its translations (they can't exist without it). */
  entries: CatalogEntry[];
  /** Warmups: the dataset they use, when no other warmup uses it (deleted only on request). */
  dataset?: string;
}

export function planDeletion(catalog: Catalog, entry: CatalogEntry): DeletionPlan {
  const translations = entry.translationOf ? [] : catalog.entries.filter((e) => e.type === entry.type && e.translationOf === entry.id);
  const entries = [entry, ...translations];
  const keys = new Set(entries.map((e) => e.key));
  const dataset = entry.dataset && !catalog.entries.some((e) => e.dataset === entry.dataset && !keys.has(e.key)) ? entry.dataset : undefined;
  return { entries, ...(dataset ? { dataset } : {}) };
}

/** Folders that belong to an item as a whole (repository paths). */
function foldersOf(entry: CatalogEntry): string[] {
  if (entry.type === 'cards' && entry.source) return [`content/${entry.source.replace(/\/[^/]+$/, '')}`];
  if (entry.type === 'quiz') return [`content/${quizImagesDir(entry.id)}`];
  return [];
}

/** Thrown when the item's files are no longer on main (deleted or moved meanwhile). */
export class AlreadyDeletedError extends Error {}

/**
 * The file changes of a deletion: every file of the items (and of the dataset when asked for),
 * read from main so nothing is left behind, plus the entries appended to deleted.yml.
 */
export async function deletionChanges(github: GitHub, plan: DeletionPlan, options: { withDataset: boolean; today: string }): Promise<{ files: FileChange[]; changes: string[] }> {
  const paths = new Set<string>();
  for (const entry of plan.entries) {
    const folders = foldersOf(entry);
    const own = (await Promise.all(folders.map((f) => github.listFilesDeep(f)))).flat();
    const source = entry.source && `content/${entry.source}`;
    if (source && !own.includes(source) && !(await github.getFile(source))) throw new AlreadyDeletedError(source);
    if (source) paths.add(source);
    own.forEach((p) => paths.add(p));
  }
  const datasetFiles = options.withDataset && plan.dataset ? await github.listFilesDeep(`content/datasets/${plan.dataset}`) : [];
  datasetFiles.forEach((p) => paths.add(p));

  const listPath = `content/${DELETED_FILE}`;
  const current = (await github.getFile(listPath))?.text;
  const listed = new Set(parseDeleted(current).entries.map((e) => e.key));
  const added = plan.entries.filter((e) => !listed.has(e.key)).map((e) => ({ key: e.key, title: e.title, deleted: options.today }));

  const files: FileChange[] = [...[...paths].sort().map((path) => ({ path, content: null })), ...(added.length ? [{ path: listPath, content: deletedYamlAppend(current, added) }] : [])];
  const changes = [
    ...plan.entries.map((e) => `Deleted ${e.type} \`${e.id}\` (${e.title})${e.translationOf ? `, a translation of \`${e.translationOf}\`` : ''}.`),
    ...(datasetFiles.length ? [`Deleted dataset \`${plan.dataset}\`, which no other warmup used.`] : []),
    `Listed in \`${listPath}\`: once merged, the app removes the items' assignments, results, reports and live sessions, and each student's progress and attempts.`,
  ];
  return { files, changes };
}
