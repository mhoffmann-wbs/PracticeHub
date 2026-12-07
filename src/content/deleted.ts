import { stringify } from 'yaml';
import { z } from 'zod';
import type { Issue } from './issues.ts';
import { parseYaml } from './yaml.ts';

// Items deleted from the library (content/deleted.yml). A deletion's pull request removes the
// files and adds the item here, so once it is merged the catalog says for certain the item is
// gone (not just missing from an older catalog): the app then cleans up what Firestore and the
// browser keep about it, and the build refuses a new item with the same id, which would inherit
// the old one's progress and reports.

export const DELETED_FILE = 'deleted.yml';

const deletedEntrySchema = z.strictObject({
  /** The content key, "<type>:<id>". */
  key: z.string().regex(/^[a-z]+:[a-z0-9][a-z0-9-]*$/, 'expected "<type>:<id>"'),
  title: z.string().min(1),
  /** The day the deletion was published, YYYY-MM-DD. */
  deleted: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'expected YYYY-MM-DD'),
});
export type DeletedEntry = z.infer<typeof deletedEntrySchema>;

// A file with only comments parses as nothing.
const deletedFileSchema = z.array(deletedEntrySchema).or(z.strictObject({}).transform((): DeletedEntry[] => []));

/** Parses deleted.yml (optional: no file, nothing deleted); checks keys are unique. */
export function parseDeleted(text: string | undefined): { entries: DeletedEntry[]; issues: Issue[] } {
  if (text === undefined) return { entries: [], issues: [] };
  const result = parseYaml(text, deletedFileSchema, DELETED_FILE);
  const issues = [...result.issues];
  const entries = result.data ?? [];
  const seen = new Set<string>();
  entries.forEach((entry, i) => {
    if (seen.has(entry.key)) issues.push({ severity: 'error', file: DELETED_FILE, line: result.lineOf([i, 'key']), message: `"${entry.key}" is listed twice` });
    seen.add(entry.key);
  });
  return { entries, issues };
}

const HEADER = `# Items deleted from the library, written by the app's Delete button (or by hand, together with
# removing the item's files). Never remove an entry: the app cleans up assignments, results,
# reports, live sessions and students' progress of these items, and the build refuses a new item
# that reuses one of these ids.
`;

/** New entries appended to deleted.yml (created with its comment when missing). */
export function deletedYamlAppend(current: string | undefined, entries: readonly DeletedEntry[]): string {
  const scalar = (v: string) => stringify(v, { lineWidth: 0 }).trimEnd();
  const lines = entries.map((e) => `- key: ${e.key}\n  title: ${scalar(e.title)}\n  deleted: ${e.deleted}\n`);
  const base = current?.trim() ? current.replace(/\n*$/, '\n') : HEADER;
  return `${base}${lines.join('')}`;
}
