import { describe, expect, it } from 'vitest';
import { buildContent } from '../build';
import type { SourceFile } from '../contentType';
import { formatIssue } from '../issues';
import { MAX_IMAGE_BYTES } from '../images';
import { quizItemSchema, quizKeySchema } from './model';
import { parseQuiz } from './parse';
import { serializeQuiz } from './serialize';

const vocab: SourceFile[] = [
  { path: 'site.yml', text: 'title: PracticeHub\ndefaultLanguage: en\n' },
  { path: 'courses.yml', text: '- id: data-science\n  name: { en: Data Science, de: Data Science }\n' },
  { path: 'topics.yml', text: '- id: sql\n  name: { en: SQL, de: SQL }\n  courses: [data-science]\n' },
];

const QUIZ = `---
id: joins
title: Joins
courses: [data-science]
topics: [sql]
---

![Two tables](images/tables.svg)

## Which join keeps every row of the left table? {#q-01 .single}
![Venn diagram](images/venn.png)

- [ ] INNER JOIN
- [x] LEFT JOIN ![left](images/left.svg)

> Only the left table's rows are all kept: ![left](images/left.svg)
`;

const png = new Uint8Array([137, 80, 78, 71]);
const image = (name: string, bytes = png): SourceFile => ({ path: `quizzes/images/joins/${name}`, text: '', bytes });
const quiz = (text = QUIZ): SourceFile => ({ path: 'quizzes/joins.md', text });

describe('quiz images', () => {
  it('publishes images next to the quiz and lists them in the item', () => {
    const result = buildContent([...vocab, quiz(), image('tables.svg'), image('venn.png'), image('left.svg'), image('spare.png')]);
    expect(result.issues.map(formatIssue)).toEqual(['quizzes/images/joins/spare.png: warning: image not used by any question']);
    expect(result.assets.get('quiz/joins/images/venn.png')).toEqual(png);
    expect([...result.assets.keys()].filter((k) => k.startsWith('quiz/')).sort()).toEqual(['left.svg', 'spare.png', 'tables.svg', 'venn.png'].map((n) => `quiz/joins/images/${n}`));
    const item = quizItemSchema.parse(JSON.parse(result.outputs.get('quiz/joins.json')!));
    expect(item.images).toEqual(['left.svg', 'spare.png', 'tables.svg', 'venn.png']);
    // The images are listed, but the answers stay in the key.
    expect(JSON.stringify(item)).not.toContain('"correct"');
    expect(quizKeySchema.parse(JSON.parse(result.outputs.get('quiz/joins.key.json')!)).questions['q-01']?.explanation).toContain('images/left.svg');
  });

  it('checks names, sizes and missing images, and keeps a broken quiz out', () => {
    const result = buildContent([...vocab, quiz(), image('tables.svg'), image('venn.png'), image('Big Photo.png', new Uint8Array(MAX_IMAGE_BYTES + 1)), image('huge.png', new Uint8Array(MAX_IMAGE_BYTES + 1))]);
    expect(result.issues.map(formatIssue)).toEqual([
      expect.stringContaining('quizzes/images/joins/Big Photo.png: image names use lowercase letters'),
      'quizzes/images/joins/huge.png: image is 1025 KB; keep images under 1024 KB',
      'quizzes/joins.md: question q-01: image "images/left.svg" not found in quizzes/images/joins/',
      'quizzes/images/joins/huge.png: warning: image not used by any question',
    ]);
    expect(result.outputs.has('quiz/joins.json')).toBe(false);
  });

  it('has no image list without images, and warns about images of no quiz', () => {
    const plain = QUIZ.replace(/!\[[^\]]*\]\(images\/[^)]+\)/g, '');
    const result = buildContent([...vocab, quiz(plain), { path: 'quizzes/images/gone/x.png', text: '', bytes: png }]);
    expect(result.issues.map(formatIssue)).toEqual(['quizzes/images/gone/x.png: warning: ignored: no quiz with id "gone" for quizzes/images/gone/']);
    expect(quizItemSchema.parse(JSON.parse(result.outputs.get('quiz/joins.json')!)).images).toBeUndefined();
  });

  it('keeps image links when a quiz is written back', () => {
    const parsed = parseQuiz(QUIZ, 'quizzes/joins.md').quiz!;
    expect(parseQuiz(serializeQuiz(parsed), 'quizzes/joins.md').quiz).toEqual(parsed);
    expect(serializeQuiz(parsed)).toContain('![Venn diagram](images/venn.png)');
  });
});
