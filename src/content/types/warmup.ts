import type { BuiltItem, ContentTypeDef } from '../contentType.ts';
import { addMissingFrontMatterId, addMissingHeadingIds } from '../ids.ts';
import type { Issue } from '../issues.ts';
import { plainText } from '../markdown.ts';
import { contentKey } from '../schema.ts';
import { newTaskId, splitWarmup } from '../warmups/model.ts';
import { parseWarmup } from '../warmups/parse.ts';

// Warmups: one Markdown file per warmup in content/warmups/ (format: content/README.md). The
// build writes the warmup without solutions (warmup/<id>.json) and the key (warmup/<id>.key.json).

const EXCERPT_LENGTH = 1500;

export const warmupType: ContentTypeDef = {
  type: 'warmup',
  dir: 'warmups',
  build(files, ctx) {
    const issues: Issue[] = [];
    const items: BuiltItem[] = [];
    const courseIds = new Set(ctx.vocab.courses.map((c) => c.id));
    const topicIds = new Set(ctx.vocab.topics.map((t) => t.id));

    for (const file of files) {
      if (!file.path.endsWith('.md')) {
        issues.push({ severity: 'warning', file: file.path, message: 'ignored: warmups are .md files' });
        continue;
      }
      const parsed = parseWarmup(file.text, file.path);
      issues.push(...parsed.issues);
      const { warmup, lineOf } = parsed;
      if (!warmup || !lineOf) continue;
      const { meta } = warmup;

      const before = issues.length;
      meta.courses.forEach((c, i) => {
        if (!courseIds.has(c)) issues.push({ severity: 'error', file: file.path, line: lineOf(['courses', i]), message: `unknown course "${c}" (see courses.yml)` });
      });
      meta.topics.forEach((t, i) => {
        if (!topicIds.has(t)) issues.push({ severity: 'error', file: file.path, line: lineOf(['topics', i]), message: `unknown topic "${t}" (add it to topics.yml)` });
      });
      if (meta.set && !ctx.vocab.sets.some((st) => st.id === meta.set)) {
        issues.push({ severity: 'error', file: file.path, line: lineOf(['set']), message: `unknown set "${meta.set}" (add it to sets.yml)` });
      }
      const dataset = meta.dataset ? ctx.datasets.get(meta.dataset) : undefined;
      if (meta.dataset && !dataset) issues.push({ severity: 'error', file: file.path, line: lineOf(['dataset']), message: `unknown dataset "${meta.dataset}" (content/datasets/)` });
      if (meta.language === 'sql' && dataset?.kind === 'files') issues.push({ severity: 'error', file: file.path, line: lineOf(['dataset']), message: `dataset "${dataset.id}" has data files, not a database: only Python warmups can use it` });
      if (meta.language === 'sql' && meta.packages.length) issues.push({ severity: 'error', file: file.path, line: lineOf(['packages']), message: 'packages are for Python warmups' });
      if (issues.length > before) continue;

      const lang = meta.lang ?? ctx.vocab.site.defaultLanguage;
      const { item, key } = splitWarmup(warmup, contentKey('warmup', meta.id), lang, dataset ?? null);
      items.push({
        file: file.path,
        idLine: lineOf(['id']),
        item,
        extra: { key },
        entry: {
          key: item.key,
          type: 'warmup',
          id: meta.id,
          title: meta.title,
          description: meta.description,
          courses: meta.courses,
          topics: meta.topics,
          lang,
          visibility: meta.visibility,
          excerpt: plainText([warmup.intro, ...warmup.tasks.map((t) => `${t.title} ${t.prompt}`)].join('\n')).slice(0, EXCERPT_LENGTH),
          count: warmup.tasks.length,
          minutes: Math.max(5, warmup.tasks.length * 5),
          source: file.path,
          ...(meta.set ? { set: meta.set } : {}),
          ...(meta.series ? { series: meta.series } : {}),
          ...(meta.dataset ? { dataset: meta.dataset } : {}),
          ...(meta.order !== undefined ? { order: meta.order } : {}),
        },
      });
    }
    return { items, issues };
  },
  addIds(text, path) {
    const withId = addMissingFrontMatterId(text, path) ?? text;
    return addMissingHeadingIds(withId, newTaskId) ?? (withId === text ? undefined : withId);
  },
};
