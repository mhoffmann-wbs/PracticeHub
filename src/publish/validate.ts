import { translationIssues } from '../content/translations';
import type { SourceFile } from '../content/contentType';
import type { Catalog } from '../content/schema';
import type { Issue } from '../content/issues';
import { contentTypes } from '../content/types';
import type { ContentSet, Topic } from '../content/vocabSchema';
import { stringify } from 'yaml';

// Checks a file the way the content build will, before it is published, using the vocabulary
// from the catalog plus any new topics and sets that go into the same pull request.

export function validateContentFile(path: string, text: string, catalog: Catalog, newTopics: Topic[] = [], newSets: ContentSet[] = []): Issue[] {
  return validateContentFiles([{ path, text }], catalog, newTopics, newSets);
}

/**
 * The files of one item of one type (e.g. a flashcard pack's folder), checked together. Images
 * come with their bytes, or without (only the name) when they are already on main.
 */
export function validateContentFiles(files: readonly SourceFile[], catalog: Catalog, newTopics: Topic[] = [], newSets: ContentSet[] = []): Issue[] {
  const relative = files.map((f) => ({ ...f, path: f.path.replace(/^content\//, '') }));
  const first = relative[0]?.path ?? '';
  const type = contentTypes.find((t) => first.startsWith(`${t.dir}/`));
  if (!type || relative.some((f) => !f.path.startsWith(`${type.dir}/`))) return [{ severity: 'error', file: first, message: 'not a content file' }];
  const vocab = { site: { title: '', defaultLanguage: catalog.defaultLanguage }, courses: catalog.courses, topics: [...catalog.topics, ...newTopics], sets: [...catalog.sets, ...newSets] };
  const { issues, items } = type.build(relative, { vocab, datasets: new Map(catalog.datasets.map((d) => [d.id, d])) });
  // Ids are unique per type: another item must not use this one's id.
  for (const item of items) {
    const clash = catalog.entries.find((e) => e.key === item.entry.key && e.source !== item.file);
    if (clash) issues.push({ severity: 'error', file: item.file, message: `id "${item.entry.id}" is already used by ${clash.source ?? clash.key}` });
    else if (catalog.deleted.includes(item.entry.key)) issues.push({ severity: 'error', file: item.file, message: `id "${item.entry.id}" belonged to a deleted item; choose another id` });
  }
  issues.push(...translationIssues(items, catalog.entries));
  return issues;
}

/** New topics as an entry appended to content/topics.yml (same style as the file). */
export function topicsYamlAppend(current: string, topics: Topic[]): string {
  const scalar = (v: unknown) => stringify(v, { lineWidth: 0 }).trimEnd();
  const entries = topics.map((t) => `- id: ${t.id}\n  name: { en: ${scalar(t.name.en)}, de: ${scalar(t.name.de)} }\n  courses: [${t.courses.join(', ')}]\n`);
  return `${current.replace(/\n*$/, '\n')}${entries.join('')}`;
}

/** New sets as entries appended to content/sets.yml (same style as the file; created when missing). */
export function setsYamlAppend(current: string, sets: ContentSet[]): string {
  const scalar = (v: unknown) => stringify(v, { lineWidth: 0 }).trimEnd();
  const entries = sets.map((st) => `- id: ${st.id}\n  name: { en: ${scalar(st.name.en)}, de: ${scalar(st.name.de)} }\n`);
  return `${current.trim() ? current.replace(/\n*$/, '\n') : ''}${entries.join('')}`;
}
