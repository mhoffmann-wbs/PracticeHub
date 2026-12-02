import type { BuiltItem, ContentTypeDef, SourceFile } from '../contentType.ts';
import { cardCount, newCardId, toCardsItem } from '../cards/model.ts';
import { parsePack } from '../cards/parse.ts';
import { addMissingHeadingIds } from '../ids.ts';
import type { Issue } from '../issues.ts';
import { plainText, splitFrontMatter } from '../markdown.ts';
import { contentKey } from '../schema.ts';

// Flashcard packs: one folder per pack in content/flashcards/ (format: content/README.md). The
// build writes the whole pack as cards/<id>.json.

const EXCERPT_LENGTH = 1500;
const DIR = 'flashcards';

export const cardsType: ContentTypeDef = {
  type: 'cards',
  dir: DIR,
  build(files, ctx) {
    const issues: Issue[] = [];
    const items: BuiltItem[] = [];
    const courseIds = new Set(ctx.vocab.courses.map((c) => c.id));
    const topicIds = new Set(ctx.vocab.topics.map((t) => t.id));

    const folders = new Map<string, SourceFile[]>();
    for (const file of files) {
      const parts = file.path.split('/');
      if (parts.length < 3) {
        issues.push({ severity: 'warning', file: file.path, message: 'ignored: flashcard packs are folders (flashcards/<pack>/pack.md)' });
        continue;
      }
      const dir = parts.slice(0, 2).join('/');
      folders.set(dir, [...(folders.get(dir) ?? []), file]);
    }

    for (const [dir, own] of folders) {
      const parsed = parsePack(own, dir);
      issues.push(...parsed.issues);
      const { pack, lineOf } = parsed;
      if (!pack || !lineOf) continue;
      const packPath = `${dir}/pack.md`;

      const before = issues.length;
      pack.meta.courses.forEach((c, i) => {
        if (!courseIds.has(c)) issues.push({ severity: 'error', file: packPath, line: lineOf(['courses', i]), message: `unknown course "${c}" (see courses.yml)` });
      });
      pack.meta.topics.forEach((t, i) => {
        if (!topicIds.has(t)) issues.push({ severity: 'error', file: packPath, line: lineOf(['topics', i]), message: `unknown topic "${t}" (add it to topics.yml)` });
      });
      for (const s of pack.subtopics) {
        for (const t of s.topics ?? []) {
          if (!topicIds.has(t)) issues.push({ severity: 'error', file: `${dir}/${s.id}.md`, message: `unknown topic "${t}" (add it to topics.yml)` });
        }
      }
      if (issues.length > before) continue;

      const { meta } = pack;
      const lang = meta.lang ?? ctx.vocab.site.defaultLanguage;
      const key = contentKey('cards', meta.id);
      const item = toCardsItem(pack, key, lang);
      const count = cardCount(pack);
      items.push({
        file: packPath,
        idLine: lineOf(['id']),
        item,
        entry: {
          key,
          type: 'cards',
          id: meta.id,
          title: meta.title,
          description: meta.description,
          courses: meta.courses,
          topics: meta.topics,
          lang,
          visibility: meta.visibility,
          excerpt: plainText([pack.intro, ...pack.subtopics.map((s) => s.title), ...pack.subtopics.flatMap((s) => s.cards.map((c) => c.front))].join('\n')).slice(0, EXCERPT_LENGTH),
          count,
          minutes: Math.max(1, Math.round(count * 0.2)),
          source: packPath,
        },
      });
    }
    return { items, issues };
  },
  addIds(text, path) {
    if (path.endsWith('/pack.md')) {
      // The pack's id is its folder name.
      const split = splitFrontMatter(text);
      if (split.data === null || /^id\s*:/m.test(split.data)) return undefined;
      const lines = text.split('\n');
      lines.splice(1, 0, `id: ${path.split('/').slice(-2)[0]}`);
      return lines.join('\n');
    }
    return addMissingHeadingIds(text, newCardId);
  },
};
