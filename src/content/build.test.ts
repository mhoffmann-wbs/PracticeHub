import { describe, expect, it } from 'vitest';
import { buildContent } from './build';
import type { SourceFile } from './contentType';
import { deletedYamlAppend } from './deleted';
import { addMissingFrontMatterId, addMissingHeadingIds } from './ids';
import { formatIssue } from './issues';

const vocabFiles: SourceFile[] = [
  { path: 'site.yml', text: 'title: PracticeHub\ndefaultLanguage: en\n' },
  { path: 'courses.yml', text: '- id: data-science\n  name: { en: Data Science, de: Data Science }\n' },
  { path: 'topics.yml', text: '- id: pandas\n  name: { en: Pandas, de: Pandas }\n  courses: [data-science]\n' },
];

const material = (path: string, frontMatter: string, body = 'Body text') => ({ path: `materials/${path}`, text: `---\n${frontMatter}\n---\n${body}\n` });

const build = (...files: SourceFile[]) => {
  const result = buildContent([...vocabFiles, ...files]);
  return { ...result, messages: result.issues.map(formatIssue) };
};

describe('buildContent', () => {
  it('builds catalog entries and item files for valid material', () => {
    const { outputs, catalog, messages } = build(material('links.md', 'id: links\ntitle: Links\ncourses: [data-science]\ntopics: [pandas]\npinned: true', '## Pandas\n\nRead the [docs](https://pandas.pydata.org).'));
    expect(messages).toEqual([]);
    expect(catalog?.entries).toEqual([
      expect.objectContaining({ key: 'material:links', type: 'material', title: 'Links', lang: 'en', visibility: 'public', pinned: true, excerpt: 'Pandas Read the docs.', source: 'materials/links.md' }),
    ]);
    expect(JSON.parse(outputs.get('material/links.json')!)).toMatchObject({ id: 'links', body: '## Pandas\n\nRead the [docs](https://pandas.pydata.org).' });
    expect(outputs.has('catalog.json')).toBe(true);
  });

  it('reports schema problems at the line of the offending field', () => {
    const { messages, catalog } = build(material('bad.md', 'id: Bad_Id\ntitel: Oops\ncourses: [data-science]'));
    expect(messages).toEqual(
      expect.arrayContaining([
        'materials/bad.md:2: "id": must be kebab-case (lowercase letters, digits and single dashes)',
        'materials/bad.md:3: unknown field "titel"',
        expect.stringMatching(/^materials\/bad\.md:\d+: "title": /),
      ]),
    );
    expect(catalog?.entries).toEqual([]);
  });

  it('reports unknown courses and topics at their line', () => {
    const { messages } = build(material('tags.md', 'id: tags\ntitle: Tags\ncourses:\n  - data-science\n  - astrology\ntopics: [pandas, tarot]'));
    const { catalog } = build(material('tags.md', 'id: tags\ntitle: Tags\ncourses: [data-science, astrology]'));
    expect(messages).toEqual(['materials/tags.md:6: unknown course "astrology" (see courses.yml)', 'materials/tags.md:7: unknown topic "tarot" (add it to topics.yml)']);
    expect(catalog?.entries).toEqual([]);
  });

  it('puts badges.yml into the catalog and checks its rules', () => {
    const badge = (id: string, rule: string) => `- id: ${id}\n  icon: trophy\n  name: { en: N, de: N }\n  description: { en: D, de: D }\n  rule: ${rule}\n`;
    const ok = build({ path: 'badges.yml', text: badge('first-quiz', '{ type: completed, contentType: quiz, count: 1 }') });
    expect(ok.messages).toEqual([]);
    expect(ok.catalog?.badges).toEqual([{ id: 'first-quiz', icon: 'trophy', name: { en: 'N', de: 'N' }, description: { en: 'D', de: 'D' }, rule: { type: 'completed', contentType: 'quiz', count: 1 } }]);

    const bad = build({ path: 'badges.yml', text: badge('a', '{ type: topic, topic: tarot, percent: 80, questions: 20 }') + badge('a', '{ type: series, series: nowhere }') });
    expect(bad.messages).toEqual(['badges.yml:5: unknown topic "tarot" (see topics.yml)', 'badges.yml:6: duplicate id "a"']);
    expect(bad.catalog?.badges).toEqual([]);
    expect(build({ path: 'badges.yml', text: badge('c', '{ type: series, series: nowhere }') }).messages).toEqual(['badges.yml: warning: badge "c": no items in series "nowhere"']);
    expect(build({ path: 'badges.yml', text: badge('b', '{ type: magic }') }).messages).toEqual([expect.stringMatching(/^badges\.yml:5: "0\.rule\.type": Invalid discriminator/)]);
    expect(build().catalog?.badges).toEqual([]);
  });

  it('rejects duplicate ids and reports missing front matter and YAML errors', () => {
    const { messages } = build(
      material('a.md', 'id: same\ntitle: A\ncourses: [data-science]'),
      material('b.md', 'id: same\ntitle: B\ncourses: [data-science]'),
      { path: 'materials/c.md', text: '# No front matter' },
      material('d.md', 'id: d\ntitle: [unclosed\ncourses: [data-science]'),
    );
    expect(messages).toContain('materials/b.md:2: duplicate id "same" (also used in materials/a.md)');
    expect(messages).toContain('materials/c.md:1: missing front matter (a --- block with id, title, courses, ...)');
    expect(messages).toContainEqual(expect.stringMatching(/^materials\/d\.md:\d+: YAML: Flow sequence .* end with a \]$/));
  });

  it('warns about files no content type owns, and fails without vocabularies', () => {
    expect(build({ path: 'notes.txt', text: 'x' }).messages).toEqual(['notes.txt: warning: ignored: not part of any content type']);
    const bare = buildContent([material('a.md', 'id: a\ntitle: A\ncourses: [data-science]')]);
    expect(bare.issues.map(formatIssue)).toEqual(['site.yml: missing', 'courses.yml: missing', 'topics.yml: missing']);
    expect(bare.outputs.size).toBe(0);
  });

  it('checks that topics belong to known courses', () => {
    const result = buildContent([vocabFiles[0]!, vocabFiles[1]!, { path: 'topics.yml', text: '- id: aws\n  name: { en: AWS, de: AWS }\n  courses: [cloud]\n' }]);
    expect(result.issues.map(formatIssue)).toEqual(['topics.yml:3: unknown course "cloud"']);
  });

  it('changes the catalog version when content changes', () => {
    const a = build(material('x.md', 'id: x\ntitle: X\ncourses: [data-science]', 'one'));
    const b = build(material('x.md', 'id: x\ntitle: X\ncourses: [data-science]', 'two'));
    expect(a.catalog?.version).not.toBe(b.catalog?.version);
  });
});

describe('sets and translations', () => {
  const sets = { path: 'sets.yml', text: '- id: drills\n  name: { en: Drills, de: Übungen }\n' };
  const quiz = (id: string, extra: string) => ({
    path: `quizzes/${id}.md`,
    text: `---\nid: ${id}\ntitle: ${id}\ncourses: [data-science]\n${extra}\n---\n\n## Yes? {#q-1 .single}\n\n- [x] Yes\n- [ ] No\n`,
  });

  it('puts sets, set, order and translationOf into the catalog', () => {
    const { catalog, messages } = build(sets, quiz('one', 'lang: en\nset: drills\norder: 2'), quiz('one-de', 'lang: de\ntranslationOf: one\nset: drills\norder: 2'));
    expect(messages).toEqual([]);
    expect(catalog?.sets).toEqual([{ id: 'drills', name: { en: 'Drills', de: 'Übungen' } }]);
    expect(catalog?.entries).toEqual([
      expect.objectContaining({ id: 'one', set: 'drills', order: 2, translationOf: undefined }),
      expect.objectContaining({ id: 'one-de', lang: 'de', translationOf: 'one' }),
    ]);
  });

  it('works without sets.yml and reports unknown sets', () => {
    expect(build(quiz('one', 'set: drills')).messages).toEqual(['quizzes/one.md:5: unknown set "drills" (add it to sets.yml)']);
  });

  it('checks what translationOf points at', () => {
    expect(build(quiz('a', 'lang: de\ntranslationOf: missing')).messages).toEqual(['quizzes/a.md: translationOf: no quiz with id "missing"']);
    expect(build(quiz('a', 'lang: en'), quiz('b', 'lang: en\ntranslationOf: a')).messages).toEqual(['quizzes/b.md: translationOf: "a" is in the same language (en)']);
    expect(build(quiz('a', 'lang: en'), quiz('b', 'lang: de\ntranslationOf: a'), quiz('c', 'lang: en\ntranslationOf: b')).messages).toEqual([
      'quizzes/c.md: translationOf: "b" is a translation itself; point at its original "a"',
    ]);
    expect(build(quiz('a', 'lang: en'), quiz('b', 'lang: de\ntranslationOf: a'), quiz('c', 'lang: de\ntranslationOf: a')).messages).toEqual([
      'quizzes/b.md: translationOf: "a" has another de translation',
      'quizzes/c.md: translationOf: "a" has another de translation',
    ]);
  });
});

describe('deleted items', () => {
  const links = material('links.md', 'id: links\ntitle: Links\ncourses: [data-science]');

  it('lists deleted keys in the catalog and refuses a new item with a deleted id', () => {
    const deleted = { path: 'deleted.yml', text: deletedYamlAppend(undefined, [{ key: 'material:links', title: 'Links: old', deleted: '2026-12-07' }, { key: 'quiz:gone', title: 'Gone', deleted: '2026-12-07' }]) };
    expect(build(deleted).catalog?.deleted).toEqual(['material:links', 'quiz:gone']);
    const reused = build(deleted, links);
    expect(reused.messages).toEqual(['materials/links.md:2: id "links" belonged to a deleted item (deleted.yml); choose another id']);
    expect(reused.catalog?.entries).toEqual([]);
  });

  it('works without deleted.yml or with only its comment, and checks entries', () => {
    expect(build(links).catalog?.deleted).toEqual([]);
    expect(build({ path: 'deleted.yml', text: '# nothing yet\n' }).messages).toEqual([]);
    const twice = '- { key: quiz:a, title: A, deleted: 2026-12-07 }\n- { key: quiz:a, title: A, deleted: 2026-12-08 }\n- { key: a, title: B, deleted: today }\n';
    expect(build({ path: 'deleted.yml', text: twice }).messages).toEqual([expect.stringMatching(/^deleted\.yml:3: "2\.key": expected "<type>:<id>"/), expect.stringMatching(/^deleted\.yml:3: "2\.deleted": expected YYYY-MM-DD/)]);
    expect(build({ path: 'deleted.yml', text: twice.split('\n').slice(0, 2).join('\n') }).messages).toEqual(['deleted.yml:2: "quiz:a" is listed twice']);
  });

  it('appends to the file as it is', () => {
    const first = deletedYamlAppend(undefined, [{ key: 'quiz:a', title: 'A: "quoted"', deleted: '2026-12-07' }]);
    expect(first).toMatch(/^# Items deleted/);
    expect(first.endsWith('- key: quiz:a\n  title: \'A: "quoted"\'\n  deleted: 2026-12-07\n')).toBe(true);
    expect(deletedYamlAppend('# mine\n- key: quiz:a\n  title: A\n  deleted: 2026-12-07', [{ key: 'cards:b', title: 'B', deleted: '2026-12-08' }])).toBe(
      '# mine\n- key: quiz:a\n  title: A\n  deleted: 2026-12-07\n- key: cards:b\n  title: B\n  deleted: 2026-12-08\n',
    );
  });
});

describe('addMissingFrontMatterId', () => {
  it('adds an id from the file name, and leaves files with an id alone', () => {
    expect(addMissingFrontMatterId('---\ntitle: X\n---\nBody', 'materials/Exam Prep Apps.md')).toBe('---\nid: exam-prep-apps\ntitle: X\n---\nBody');
    expect(addMissingFrontMatterId('---\nid: keep\n---\n', 'materials/other.md')).toBeUndefined();
  });
});

describe('addMissingHeadingIds', () => {
  it('adds ids to ## headings without one, keeping other attributes and skipping code', () => {
    let n = 0;
    const next = () => `q-${++n}`;
    const text = '---\nid: x\n---\n## A {#q-a .single}\n## B {.multi points=2}\n```\n## not a heading\n```\n## C\n';
    expect(addMissingHeadingIds(text, next)).toBe('---\nid: x\n---\n## A {#q-a .single}\n## B {#q-1 .multi points=2}\n```\n## not a heading\n```\n## C {#q-2}\n');
    expect(addMissingHeadingIds('## A {#q-a .info}\n', next)).toBeUndefined();
  });
});
