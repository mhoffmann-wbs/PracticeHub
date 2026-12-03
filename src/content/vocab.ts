import { z } from 'zod';
import type { Issue } from './issues.ts';
import { parseYaml, type YamlResult } from './yaml.ts';
import { courseSchema, setSchema, siteSchema, topicSchema, type ContentSet, type Course, type Site, type Topic } from './vocabSchema.ts';

export { courseSchema, setSchema, siteSchema, topicSchema, type ContentSet, type Course, type Site, type Topic };

export interface Vocabulary {
  site: Site;
  courses: Course[];
  topics: Topic[];
  sets: ContentSet[];
}

export const VOCAB_FILES = { site: 'site.yml', courses: 'courses.yml', topics: 'topics.yml', sets: 'sets.yml' } as const;
/** Vocabulary files that may be missing (an empty list then). */
const OPTIONAL = new Set<keyof typeof VOCAB_FILES>(['sets']);

/** Parses site.yml, courses.yml, topics.yml and sets.yml; checks ids are unique and topics name known courses. */
export function parseVocabulary(texts: Partial<Record<keyof typeof VOCAB_FILES, string>>): { vocab?: Vocabulary; issues: Issue[] } {
  const issues: Issue[] = [];
  const read = <T>(key: keyof typeof VOCAB_FILES, schema: z.ZodType<T>): YamlResult<T> | undefined => {
    const text = texts[key] ?? (OPTIONAL.has(key) ? '[]' : undefined);
    if (text === undefined) {
      issues.push({ severity: 'error', file: VOCAB_FILES[key], message: 'missing' });
      return undefined;
    }
    const result = parseYaml(text, schema, VOCAB_FILES[key]);
    issues.push(...result.issues);
    return result;
  };

  const site = read('site', siteSchema)?.data;
  const courses = read('courses', z.array(courseSchema))?.data;
  const topicsResult = read('topics', z.array(topicSchema));
  const topics = topicsResult?.data;

  const sets = read('sets', z.array(setSchema))?.data;

  if (courses) reportDuplicates(courses, VOCAB_FILES.courses, issues);
  if (sets) reportDuplicates(sets, VOCAB_FILES.sets, issues);
  if (topics && topicsResult) {
    reportDuplicates(topics, VOCAB_FILES.topics, issues);
    const courseIds = new Set(courses?.map((c) => c.id));
    topics.forEach((topic, i) =>
      topic.courses.forEach((course, j) => {
        if (courses && !courseIds.has(course)) {
          issues.push({ severity: 'error', file: VOCAB_FILES.topics, line: topicsResult.lineOf([i, 'courses', j]), message: `unknown course "${course}"` });
        }
      }),
    );
  }

  if (!site || !courses || !topics || !sets) return { issues };
  return { vocab: { site, courses, topics, sets }, issues };
}

function reportDuplicates(items: { id: string }[], file: string, issues: Issue[]) {
  const seen = new Set<string>();
  for (const { id } of items) {
    if (seen.has(id)) issues.push({ severity: 'error', file, message: `duplicate id "${id}"` });
    seen.add(id);
  }
}
