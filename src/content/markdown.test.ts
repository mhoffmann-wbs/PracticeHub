import { describe, expect, it } from 'vitest';
import { extractFences, parseHeadingAttrs, parseTaskList, plainText, slugify, splitFrontMatter, splitSections } from './markdown';

describe('splitFrontMatter', () => {
  it('separates YAML and body and reports where the body starts', () => {
    const split = splitFrontMatter('---\nid: a\ntitle: B\n---\n\nHello');
    expect(split).toEqual({ data: 'id: a\ntitle: B', dataStartLine: 2, body: '\nHello', bodyStartLine: 5 });
  });

  it('returns null data without front matter or without a closing line', () => {
    expect(splitFrontMatter('# Title').data).toBeNull();
    expect(splitFrontMatter('---\nid: a\nno end').data).toBeNull();
  });
});

describe('parseHeadingAttrs', () => {
  it('reads id, classes and key=value pairs, quoted or not', () => {
    expect(parseHeadingAttrs('What is KMeans? {#q-71c0 .single points=1 low="Not at all"}')).toEqual({
      text: 'What is KMeans?',
      id: 'q-71c0',
      classes: ['single'],
      attrs: { points: '1', low: 'Not at all' },
    });
  });

  it('leaves headings without a trailing block alone', () => {
    expect(parseHeadingAttrs('Sets {a} in the middle')).toEqual({ text: 'Sets {a} in the middle', classes: [], attrs: {} });
  });
});

describe('splitSections', () => {
  const body = ['Intro', '## First {#a}', 'one', '```python', '## not a heading', '```', '### Sub', '## Second', 'two'].join('\n');

  it('splits at ## headings outside code fences, with file line numbers', () => {
    const { intro, sections } = splitSections(body, 10);
    expect(intro).toBe('Intro');
    expect(sections.map((s) => [s.text, s.id, s.line, s.bodyStartLine])).toEqual([
      ['First', 'a', 11, 12],
      ['Second', undefined, 17, 18],
    ]);
    expect(sections[0]?.body).toContain('## not a heading');
    expect(sections[0]?.body).toContain('### Sub');
  });

  it('can split at other levels', () => {
    expect(splitSections(body, 1, 3).sections.map((s) => s.text)).toEqual(['Sub']);
  });
});

describe('parseTaskList', () => {
  it('reads checked and unchecked items with lines, skipping code', () => {
    const text = '- [x] Clustering\n* [ ] Classification\n```\n- [x] in code\n```\n- [X] Upper';
    expect(parseTaskList(text, 5)).toEqual([
      { checked: true, text: 'Clustering', line: 5 },
      { checked: false, text: 'Classification', line: 6 },
      { checked: true, text: 'Upper', line: 10 },
    ]);
  });
});

describe('extractFences', () => {
  it('returns language, code and line of each fence, including longer and tilde fences', () => {
    const text = 'x\n```sql\nSELECT 1;\n```\n~~~~python title\nprint("```")\n~~~~';
    expect(extractFences(text, 3)).toEqual([
      { lang: 'sql', code: 'SELECT 1;', line: 4 },
      { lang: 'python', code: 'print("```")', line: 7 },
    ]);
  });
});

describe('plainText and slugify', () => {
  it('strips markup for search excerpts', () => {
    expect(plainText('## Title\n\nSee **[docs](https://x.org)** and `code`.\n\n- item')).toBe('Title See docs and code. item');
  });

  it('makes URL-safe slugs', () => {
    expect(slugify('Window functions & CTEs')).toBe('window-functions-ctes');
    expect(slugify('Übersicht: Größe')).toBe('ubersicht-grosse');
  });
});
