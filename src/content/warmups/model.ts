import { z } from 'zod';
import { commonFields, idSchema, LANGUAGES } from '../frontMatter.ts';

// Warmups (docs/plan/10-warmups-sql.md, 11-warmups-python.md): short coding tasks on a dataset,
// one Markdown file per warmup in content/warmups/. A `Warmup` is the file; the app downloads a
// `WarmupItem` (no solutions) and loads the `WarmupKey` to check answers or show solutions.

export const CODE_LANGUAGES = ['sql', 'python'] as const;
export type CodeLanguage = (typeof CODE_LANGUAGES)[number];
export const CHECKS = ['result', 'result-ordered', 'output', 'variable', 'assert', 'none'] as const;
export type Check = (typeof CHECKS)[number];
/** The checks each language supports; the first applies when a task has a solution and no `check=`. */
export const LANGUAGE_CHECKS: Record<CodeLanguage, readonly Check[]> = {
  sql: ['result', 'result-ordered', 'none'],
  python: ['none', 'output', 'variable', 'assert'],
};
/** A task's check when it names none. */
export const defaultCheck = (language: CodeLanguage, hasSolution: boolean): Check => (language === 'sql' && hasSolution ? 'result' : 'none');

/** Seconds a run may take before it is stopped, unless the warmup sets `timeout`. */
export const DEFAULT_TIMEOUT: Record<CodeLanguage, number> = { sql: 15, python: 30 };

export const warmupFrontMatterFields = {
  ...commonFields,
  language: z.enum(CODE_LANGUAGES).default('sql'),
  /** A dataset in content/datasets/. */
  dataset: idSchema.optional(),
  /** A set from sets.yml, e.g. one course's warmups; lists can be filtered by it. */
  set: idSchema.optional(),
  /** Groups warmups that belong together, e.g. one per course day. */
  series: idSchema.optional(),
  /** Position in the series (or in the set). */
  order: z.number().int().min(0).optional(),
  /** Python: packages loaded before the first run (Pyodide's own, else installed from PyPI). */
  packages: z.array(z.string().regex(/^[A-Za-z0-9][\w.-]*$/, 'must be a package name like scikit-learn')).default([]),
  /** Seconds a run may take (default 15 for SQL, 30 for Python). */
  timeout: z.number().int().min(1).max(600).optional(),
};
export const warmupFrontMatterSchema = z.strictObject(warmupFrontMatterFields);
/** For drafts in the editor and the importer: courses may still be missing. */
export const warmupDraftFrontMatterSchema = z.strictObject({ ...warmupFrontMatterFields, courses: z.array(z.string()) });
export type WarmupMeta = z.infer<typeof warmupFrontMatterSchema>;

export interface WarmupTask {
  id: string;
  title: string;
  /** Markdown. */
  prompt: string;
  hint?: string;
  starter: string;
  /** Code run before the student's (after the warmup's setup). */
  setup?: string;
  solution?: string;
  alternatives: string[];
  check: Check;
  /** check=variable:<name>: the variable compared with the solution's. */
  variable?: string;
  /** check=assert: Python run after the student's code (`### Check`). */
  checkCode?: string;
  tolerance?: number;
  columns: 'positions' | 'names';
  /** Optional: doesn't count towards 100 %. */
  bonus: boolean;
}

export interface Warmup {
  meta: WarmupMeta;
  intro: string;
  /** Code run before every task, e.g. a temporary table several tasks use. */
  setup?: string;
  tasks: WarmupTask[];
}

// ---- What the app downloads ----

export const datasetRefSchema = z.object({
  id: z.string(),
  title: z.string(),
  /** Path under content/: "datasets/<id>.sqlite.gz" (a converted dump) or "datasets/<id>.zip" (data files). */
  file: z.string(),
  /** Changes with the data; busts caches. */
  version: z.string(),
  /** sqlite: one database; files: data files that Python reads under /data/. */
  kind: z.enum(['sqlite', 'files']).default('sqlite'),
  /** kind files: the file names. */
  files: z.array(z.string()).optional(),
});
export type DatasetRef = z.infer<typeof datasetRefSchema>;

export const warmupTaskItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  prompt: z.string(),
  hint: z.string().optional(),
  starter: z.string(),
  setup: z.string().optional(),
  check: z.enum(CHECKS),
  variable: z.string().optional(),
  tolerance: z.number().optional(),
  columns: z.enum(['positions', 'names']),
  hasSolution: z.boolean(),
  bonus: z.boolean().default(false),
});
export type WarmupTaskItem = z.infer<typeof warmupTaskItemSchema>;

export const warmupItemSchema = z.object({
  key: z.string(),
  id: z.string(),
  title: z.string(),
  description: z.string().optional(),
  courses: z.array(z.string()),
  topics: z.array(z.string()),
  lang: z.enum(LANGUAGES),
  language: z.enum(CODE_LANGUAGES),
  dataset: datasetRefSchema.nullable(),
  series: z.string().optional(),
  order: z.number().optional(),
  packages: z.array(z.string()).default([]),
  /** Seconds. */
  timeout: z.number().optional(),
  intro: z.string(),
  setup: z.string().optional(),
  tasks: z.array(warmupTaskItemSchema),
});
export type WarmupItem = z.infer<typeof warmupItemSchema>;

export const warmupKeySchema = z.object({
  key: z.string(),
  tasks: z.record(z.string(), z.object({ solution: z.string().optional(), alternatives: z.array(z.string()), check: z.string().optional() })),
});
export type WarmupKey = z.infer<typeof warmupKeySchema>;

/** A task id like "t-4k2x" not in `taken`. */
export function newTaskId(taken: ReadonlySet<string>, random: () => number = Math.random): string {
  for (;;) {
    const id = `t-${Math.floor(random() * 36 ** 4)
      .toString(36)
      .padStart(4, '0')}`;
    if (!taken.has(id)) return id;
  }
}

/** Splits a warmup into what the app downloads (no solutions) and the key. */
export function splitWarmup(warmup: Warmup, key: string, lang: (typeof LANGUAGES)[number], dataset: DatasetRef | null): { item: WarmupItem; key: WarmupKey } {
  const { meta } = warmup;
  return {
    item: {
      key,
      id: meta.id,
      title: meta.title,
      ...(meta.description ? { description: meta.description } : {}),
      courses: meta.courses,
      topics: meta.topics,
      lang,
      language: meta.language,
      dataset,
      ...(meta.series ? { series: meta.series } : {}),
      ...(meta.order !== undefined ? { order: meta.order } : {}),
      packages: meta.packages,
      ...(meta.timeout !== undefined ? { timeout: meta.timeout } : {}),
      intro: warmup.intro,
      ...(warmup.setup ? { setup: warmup.setup } : {}),
      tasks: warmup.tasks.map((t) => ({
        id: t.id,
        title: t.title,
        prompt: t.prompt,
        ...(t.hint ? { hint: t.hint } : {}),
        starter: t.starter,
        ...(t.setup ? { setup: t.setup } : {}),
        check: t.check,
        ...(t.variable ? { variable: t.variable } : {}),
        ...(t.tolerance !== undefined ? { tolerance: t.tolerance } : {}),
        columns: t.columns,
        hasSolution: t.solution !== undefined,
        bonus: t.bonus,
      })),
    },
    key: {
      key,
      tasks: Object.fromEntries(
        warmup.tasks.map((t) => [t.id, { ...(t.solution !== undefined ? { solution: t.solution } : {}), alternatives: t.alternatives, ...(t.checkCode ? { check: t.checkCode } : {}) }]),
      ),
    },
  };
}
