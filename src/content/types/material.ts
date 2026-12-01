import { z } from 'zod';
import type { BuiltItem, ContentTypeDef } from '../contentType.ts';
import { parseItemFile } from '../contentType.ts';
import { commonFields } from '../frontMatter.ts';
import type { Issue } from '../issues.ts';
import { plainText } from '../markdown.ts';
import { contentKey } from '../schema.ts';
import type { MaterialItem } from './materialItem.ts';

// Learning material: one Markdown page per file in content/materials/.

export const materialFrontMatterSchema = z.strictObject({
  ...commonFields,
  /** Position in the material list (ascending, after pinned pages); unordered pages sort by title. */
  order: z.number().int().optional(),
  pinned: z.boolean().default(false),
});

const EXCERPT_LENGTH = 1500;

export const materialType: ContentTypeDef = {
  type: 'material',
  dir: 'materials',
  build(files, ctx) {
    const issues: Issue[] = [];
    const items: BuiltItem[] = [];
    for (const file of files) {
      if (!file.path.endsWith('.md')) {
        issues.push({ severity: 'warning', file: file.path, message: 'ignored: material pages are .md files' });
        continue;
      }
      const parsed = parseItemFile(file, materialFrontMatterSchema, ctx, issues);
      if (!parsed) continue;
      const { data, body } = parsed;
      const key = contentKey('material', data.id);
      const item: MaterialItem = {
        key,
        id: data.id,
        title: data.title,
        description: data.description,
        courses: data.courses,
        topics: data.topics,
        lang: data.lang,
        body: body.trim(),
      };
      items.push({
        file: file.path,
        idLine: parsed.lineOf(['id']),
        item,
        entry: {
          key,
          type: 'material',
          id: data.id,
          title: data.title,
          description: data.description,
          courses: data.courses,
          topics: data.topics,
          lang: data.lang,
          visibility: data.visibility,
          excerpt: plainText(body).slice(0, EXCERPT_LENGTH),
          pinned: data.pinned,
          order: data.order,
          source: file.path,
        },
      });
    }
    return { items, issues };
  },
};
