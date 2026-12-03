import { describe, expect, it } from 'vitest';
import { buildContent } from '../build';
import type { SourceFile } from '../contentType';
import { blueprintTitles } from '../importers/blueprint';
import { deckMarkdown, importDelimited, importHtmlDeck, importPrepJson, packFromZip, packToZip, parseDelimited, plainToMarkdown } from '../importers/cards';
import { formatIssue } from '../issues';
import { renderMarkdown } from '../../ui/renderMarkdown';
import { imageName, imageRefs, MAX_IMAGE_BYTES } from '../images';
import { cardCount, cardsItemSchema } from './model';
import { parsePack } from './parse';
import { serializePack } from './serialize';
import { cardsType } from '../types/cards';
import prepJson from '../../../tests/fixtures/flashcards/clf-c02-1.1.json?raw';
import tableauHtml from '../../../tests/fixtures/flashcards/tableau-excerpt.html?raw';
import pcepBlueprint from '../../../tests/fixtures/flashcards/pcep-blueprint.ts.txt?raw';
import pcep111 from '../../../tests/fixtures/flashcards/pcep-1.1.1.json?raw';
import pcep221 from '../../../tests/fixtures/flashcards/pcep-2.2.1.json?raw';
import fixturePack from '../../../tests/fixtures/content/flashcards/sql-basics/pack.md?raw';
import fixtureFiltering from '../../../tests/fixtures/content/flashcards/sql-basics/filtering.md?raw';
import fixtureGrouping from '../../../tests/fixtures/content/flashcards/sql-basics/grouping.md?raw';

const vocab: SourceFile[] = [
  { path: 'site.yml', text: 'title: PracticeHub\ndefaultLanguage: en\n' },
  { path: 'courses.yml', text: '- id: data-science\n  name: { en: Data Science, de: Data Science }\n' },
  { path: 'topics.yml', text: '- id: pandas\n  name: { en: Pandas, de: Pandas }\n  courses: [data-science]\n' },
];

const PACK = `---
id: pandas-basics
title: Pandas basics
courses: [data-science]
topics: [pandas]
subtopics:
  - { id: groupby, title: Grouping, group: Aggregation }
  - { id: select, title: Selecting rows }
---

Short cards on everyday pandas.
`;

const GROUPBY = `## What does \`df.groupby("city")\` return? {#c-01}
A \`DataFrameGroupBy\` object. Nothing is computed until you aggregate (\`.mean()\`, \`.agg(...)\`).

## {#c-02}
Front with code:

    df.groupby("a")["b"].sum()
???
The sum of \`b\` per value of \`a\`, as a Series.
`;

const SELECT = `---
topics: [pandas]
---

## How do you keep the rows where \`a\` > 1? {#c-03}
\`df[df["a"] > 1]\`
`;

const packFiles = (dir = 'flashcards/pandas-basics'): SourceFile[] => [
  { path: `${dir}/pack.md`, text: PACK },
  { path: `${dir}/groupby.md`, text: GROUPBY },
  { path: `${dir}/select.md`, text: SELECT },
];

describe('flashcard packs', () => {
  it('parse: subtopics in order, cards with heading or ??? fronts', () => {
    const { pack, issues } = parsePack(packFiles(), 'flashcards/pandas-basics');
    expect(issues).toEqual([]);
    expect(pack?.meta).toMatchObject({ id: 'pandas-basics', newPerDay: 20 });
    expect(pack?.intro).toBe('Short cards on everyday pandas.');
    expect(pack?.subtopics.map((s) => [s.id, s.title, s.group, s.topics, s.cards.length])).toEqual([
      ['groupby', 'Grouping', 'Aggregation', undefined, 2],
      ['select', 'Selecting rows', undefined, ['pandas'], 1],
    ]);
    expect(pack?.subtopics[0]?.cards[1]).toEqual({ id: 'c-02', front: 'Front with code:\n\n    df.groupby("a")["b"].sum()', back: 'The sum of `b` per value of `a`, as a Series.' });
  });

  it('serialize and parse round-trip', () => {
    const { pack } = parsePack(packFiles(), 'flashcards/pandas-basics');
    const files = serializePack(pack!).map((f) => ({ ...f, path: `flashcards/pandas-basics/${f.path}` }));
    expect(parsePack(files, 'flashcards/pandas-basics').pack).toEqual(pack);
    // Titles with commas or braces stay intact in the subtopic list.
    const commas = { ...pack!, subtopics: [{ ...pack!.subtopics[0]!, title: 'Billing, budget, and {costs}', group: 'Domain 4: "Billing"' }] };
    expect(parsePack(serializePack(commas), '').pack?.subtopics[0]).toMatchObject({ title: 'Billing, budget, and {costs}', group: 'Domain 4: "Billing"' });
    // Headings inside a card would split it: they are demoted.
    const tricky = { ...pack!, subtopics: [{ id: 'x', title: 'X', cards: [{ id: 'c-9', front: 'Ends with {braces}', back: '## Not a card\ntext' }] }] };
    const again = parsePack(serializePack(tricky), '', {}).pack;
    expect(again?.subtopics[0]?.cards[0]).toEqual({ id: 'c-9', front: 'Ends with {braces}', back: '### Not a card\ntext' });
  });

  it('writes files in the repo format unchanged (so pull requests only show real edits)', () => {
    const files = [
      { path: 'pack.md', text: fixturePack },
      { path: 'filtering.md', text: fixtureFiltering },
      { path: 'grouping.md', text: fixtureGrouping },
    ];
    expect(serializePack(parsePack(files, '').pack!)).toEqual(files);
  });

  it('reports missing files, ids, backs and duplicate card ids', () => {
    const dir = 'flashcards/pandas-basics';
    const messages = (files: SourceFile[]) => parsePack(files, dir).issues.map(formatIssue);
    expect(messages([{ path: `${dir}/pack.md`, text: PACK }])).toEqual(['flashcards/pandas-basics/pack.md:7: subtopic "groupby" has no file groupby.md', 'flashcards/pandas-basics/pack.md:8: subtopic "select" has no file select.md']);
    const broken = [...packFiles().slice(0, 2), { path: `${dir}/select.md`, text: '## No id\nback\n\n## Dup {#c-01}\nback\n\n## Empty back {#c-04}\n' }];
    expect(messages(broken)).toEqual([
      expect.stringContaining('select.md:1: card without an id'),
      expect.stringContaining('select.md:7: card c-04 has no back'),
    ]);
    const dup = [...packFiles().slice(0, 2), { path: `${dir}/select.md`, text: '## Dup {#c-01}\nback\n' }];
    expect(messages(dup)).toEqual(['flashcards/pandas-basics/select.md:1: card id "c-01" is also used in flashcards/pandas-basics/groupby.md']);
    expect(messages([...packFiles(), { path: `${dir}/extra.md`, text: '' }])).toEqual(['flashcards/pandas-basics/extra.md: warning: ignored: not listed in the subtopics of pack.md']);
  });

  it('keeps where a pack was imported from', () => {
    const { pack } = parsePack(packFiles(), 'flashcards/pandas-basics');
    const source = { url: 'https://github.com/o/r/tree/main/src/content/flashcards', grouping: 'task' as const };
    const files = serializePack({ ...pack!, meta: { ...pack!.meta, importedFrom: source } });
    expect(files[0]!.text).toContain('importedFrom: { url: https://github.com/o/r/tree/main/src/content/flashcards, grouping: task }\n');
    expect(parsePack(files, '', { draft: true }).pack?.meta.importedFrom).toEqual(source);
    const unsafe = files[0]!.text.replace('https://github.com/o/r/tree/main/src/content/flashcards', '"javascript:alert(1)"');
    expect(parsePack([{ path: 'pack.md', text: unsafe }, ...files.slice(1)], '', { draft: true }).pack).toBeUndefined();
  });

  it('builds a catalog entry and the pack JSON', () => {
    const result = buildContent([...vocab, ...packFiles()]);
    expect(result.issues.map(formatIssue)).toEqual([]);
    expect(result.catalog?.entries).toEqual([expect.objectContaining({ key: 'cards:pandas-basics', type: 'cards', count: 3, source: 'flashcards/pandas-basics/pack.md' })]);
    const item = cardsItemSchema.parse(JSON.parse(result.outputs.get('cards/pandas-basics.json')!));
    expect(item.subtopics.map((s) => s.cards.map((c) => c.id))).toEqual([['c-01', 'c-02'], ['c-03']]);
    expect(buildContent([...vocab, ...packFiles('flashcards/other')]).issues.map(formatIssue)).toEqual(['flashcards/other/pack.md:2: id "pandas-basics" must match the folder name "other"']);
  });

  it('publishes images next to the pack and checks them', () => {
    const dir = 'flashcards/pandas-basics';
    const png = new Uint8Array([137, 80, 78, 71]);
    const withImage = packFiles().map((f) => (f.path.endsWith('select.md') ? { ...f, text: f.text.replace('`df[df["a"] > 1]`', '`df[df["a"] > 1]`\n\n![Mask](images/mask.png)') } : f));
    const result = buildContent([...vocab, ...withImage, { path: `${dir}/images/mask.png`, text: '', bytes: png }, { path: `${dir}/images/spare.svg`, text: '', bytes: png }]);
    expect(result.issues.map(formatIssue)).toEqual(['flashcards/pandas-basics/images/spare.svg: warning: image not used by any card']);
    expect(result.assets.get('cards/pandas-basics/images/mask.png')).toEqual(png);
    expect(cardsItemSchema.parse(JSON.parse(result.outputs.get('cards/pandas-basics.json')!)).images).toEqual(['mask.png', 'spare.svg']);

    const broken = buildContent([...vocab, ...withImage, { path: `${dir}/images/Big Photo.png`, text: '', bytes: new Uint8Array(MAX_IMAGE_BYTES + 1) }]);
    expect(broken.issues.map(formatIssue)).toEqual([
      expect.stringContaining('images/Big Photo.png: image names use lowercase letters'),
      'flashcards/pandas-basics/select.md: card c-03: image "images/mask.png" not found in the pack\'s images folder',
    ]);
    expect(broken.outputs.has('cards/pandas-basics.json')).toBe(false);
  });

  it('names uploaded images safely', () => {
    expect(imageName('My Chart (1).PNG', new Set())).toBe('my-chart-1.png');
    expect(imageName('photo.jpeg', new Set(['photo.jpg']))).toBe('photo-2.jpg');
    expect(imageRefs('![a](images/x.png) and ![b](./images/y%20z.svg) ![c](https://e.com/images/n.png) ![a](images/x.png)')).toEqual(['x.png', 'y z.svg']);
  });

  it('adds missing pack and card ids', () => {
    expect(cardsType.addIds!('---\ntitle: X\n---\n', 'flashcards/my-pack/pack.md')).toBe('---\nid: my-pack\ntitle: X\n---\n');
    const added = cardsType.addIds!('## Front\nback\n\n##\nfront\n???\nback\n', 'flashcards/my-pack/a.md')!;
    expect(added).toMatch(/^## Front \{#c-[a-z0-9]{4}\}\nback\n\n## \{#c-[a-z0-9]{4}\}\nfront/);
  });
});

describe('flashcard importers', () => {
  it('prep-app JSON: a subtopic per objective, ids kept', () => {
    const { pack, issues } = importPrepJson([{ name: '1.1.json', text: prepJson }], 'AWS Cloud Practitioner');
    expect(issues).toEqual([]);
    expect(pack?.meta).toMatchObject({ id: 'aws-cloud-practitioner', visibility: 'hidden', courses: [] });
    expect(pack?.subtopics.map((s) => [s.id, s.title, s.group, s.cards.length])).toEqual([
      ['1-1-1', '1.1.1', '1.1', 4],
      ['1-1-2', '1.1.2', '1.1', 4],
      ['1-1-3', '1.1.3', '1.1', 4],
    ]);
    expect(pack?.subtopics[0]?.cards[0]?.id).toBe('1-1-c01');
    // Valid in the repo once courses are chosen.
    const files = serializePack({ ...pack!, meta: { ...pack!.meta, courses: ['data-science'] } }).map((f) => ({ ...f, path: `flashcards/aws-cloud-practitioner/${f.path}` }));
    expect(buildContent([...vocab, ...files]).issues).toEqual([]);
  });

  it('prep-app code cards: the code on the front, what it prints or raises on the back', () => {
    const files = [
      { name: '1.1.1.json', text: pcep111 },
      { name: '2.2.1.json', text: pcep221 },
    ];
    const { pack, issues } = importPrepJson(files, 'PCEP');
    expect(issues).toEqual([]);
    const card = (id: string) => pack!.subtopics.flatMap((s) => s.cards).find((c) => c.id === id)!;
    expect(card('2-2-1-c01').front).toBe('What does this print?\n\n```python\ncount = 1\nwhile count <= 3:\n    print("round", count)\n    count = count + 1\n```');
    expect(card('2-2-1-c01').back).toBe('**Output**\n\n```\nround 1\nround 2\nround 3\n```\n\nThe loop runs while `count <= 3`. After the third round `count` is 4, the condition is false and the loop ends.');
    expect(card('2-2-1-c02').front).toBe('What three things does a working `while` loop need for its loop-control variable?');
    // Printed something, then failed; or failed straight away.
    expect(card('1-1-1-c05').back).toMatch(/^\*\*Output\*\*\n\n```\nPacking the bag\n```\n\nThen it raises `NameError`\.\n\nThe first line/);
    // Code cards survive the pack format.
    const { pack: again } = parsePack(serializePack(pack!), '', { draft: true });
    expect(again?.subtopics).toEqual(pack!.subtopics);
  });

  it('prep-app subtopics and groups are named from the app\'s blueprint', () => {
    const titles = blueprintTitles(pcepBlueprint);
    const files = [{ name: '2.2.1.json', text: pcep221 }];
    expect(importPrepJson(files, 'PCEP', 'objective', titles).pack?.meta.subtopics).toEqual([
      { id: '2-2-1', title: '2.2.1 Create condition-controlled loops using while', group: '2.2 Iterative Execution' },
    ]);
    expect(importPrepJson(files, 'PCEP', 'task', titles).pack?.meta.subtopics).toEqual([{ id: '2-2', title: '2.2 Iterative Execution', group: '2 Control Flow: Conditional Blocks and Loops' }]);
    // Ids the blueprint doesn't know keep their number only.
    expect(importPrepJson(files, 'PCEP', 'task', new Map([['2', 'Control Flow']])).pack?.meta.subtopics).toEqual([{ id: '2-2', title: '2.2', group: '2 Control Flow' }]);
  });

  it('prep-app cards placed by objectives or areas lists', () => {
    const text = JSON.stringify([
      { id: '1.1-c001', objectives: ['1.1.2', '1.1.3'], kind: 'term', front: 'Live connection', back: 'Queries the source.' },
      { id: '011.1-c01', areas: ['011.1.1'], terms: ['011.1.t4'], front: 'What is Linux?', back: 'The kernel.' },
      { id: 'x', front: 'Nowhere', back: 'No objective.' },
    ]);
    const { pack, issues } = importPrepJson([{ name: 'mixed.json', text }], 'Mixed', 'task');
    expect(pack?.subtopics.map((s) => [s.id, s.cards.map((c) => c.id)])).toEqual([
      ['1-1', ['1-1-c001']],
      ['011-1', ['011-1-c01']],
    ]);
    expect(issues.map((i) => i.message)).toEqual(['card 3 skipped: needs id, objectiveId, front and back']);
  });

  it('prep-app text is plain text with code spans: shown as it is', () => {
    // As the apps show them: (c) is no ©, -- no dash, "1." no list, line breaks stay.
    const cases = [
      ['(a) a string (b) a colon (c) code', '(a) a string (b) a colon \\(c) code'],
      ['gzip refuses ("is a directory -- ignored").', 'gzip refuses ("is a directory \\-- ignored").'],
      ['1. Status 0 means a match.', '1\\. Status 0 means a match.'],
      ['an asterisk (*), _x_ and [link](y) <b>', 'an asterisk (\\*), \\_x\\_ and \\[link](y) \\<b>'],
      ['keep `a*b -- (c)` and snake_case', 'keep `a*b -- (c)` and snake_case'],
      ['- not a list\nsecond line\n\nnew paragraph', '\\- not a list\\\nsecond line\n\nnew paragraph'],
    ];
    for (const [plain, markdown] of cases) expect(plainToMarkdown(plain!)).toBe(markdown);
    const text = (md: string) => renderMarkdown(md).replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
    expect(text(plainToMarkdown('an asterisk (*), _x_ and [link](y) <b> (c) -- 1. x'))).toBe('an asterisk (*), _x_ and [link](y) <b> (c) -- 1. x');
    expect(renderMarkdown(plainToMarkdown('line one\nline two'))).toContain('<br');
  });

  it('single-page HTML app text: field pills as code, line breaks kept, lists as lists', () => {
    expect(deckMarkdown('e.g. [[Category]] on Rows and {{SUM(Sales)}} on Columns')).toBe('e.g. `Category` on Rows and `SUM(Sales)` on Columns');
    expect(deckMarkdown('Exam-style: which one?\n- A. .twb\n- B. .twbx')).toBe('Exam-style: which one?\n- A. .twb\n- B. .twbx');
    expect(deckMarkdown('First line\nsecond line\n\n**Bold** paragraph')).toBe('First line\\\nsecond line\n\n**Bold** paragraph');
  });

  it('reads ids and titles from prep-app blueprints without running them', () => {
    const source = `
      // { id: '9', title: 'commented out' }
      const re = /'[x]'/g
      export const DOMAINS = [{ id: '1', title: 'Cloud Concepts', weight: 24 }, { id: 2, title: "Security" }]
      const task = (id: string, title: string, a: string[], b: string[]) => ({ id: \`\${id}.x\`, title })
      export const TASKS = [task('1.1', 'Define the benefits.', ['Value', sub('nested', ['30-03'])], ['Reach'])]
      export const GROUPS: Record<string, string> = { '1.2': 'Design', x: 'Extras' }
      const later = { id: '1', title: 'not the first' }
    `;
    expect(Object.fromEntries(blueprintTitles(source))).toMatchObject({
      '1': 'Cloud Concepts',
      '2': 'Security',
      '1.1': 'Define the benefits.',
      '1.1.1': 'Value',
      '1.1.2': 'Reach',
      '1.2': 'Design',
      x: 'Extras',
    });
    expect(blueprintTitles(source).has('9')).toBe(false);
    const pcep = blueprintTitles(pcepBlueprint);
    expect([pcep.get('x'), pcep.get('x.1'), pcep.get('5')]).toEqual(['PCEP-30-02 extras', 'Use different numeral systems and scientific notation', 'File Handling and Module Imports']);
  });

  it('single-page HTML app: decks become subtopics, groups their groups', () => {
    const html = tableauHtml;
    const { pack, issues } = importHtmlDeck(html);
    expect(issues).toEqual([]);
    expect(pack?.meta.title).toBe('Tableau Desktop Foundations Flashcards');
    expect(pack?.subtopics.map((s) => [s.id, s.title, s.group, s.cards.length])).toEqual([
      ['exam', 'Exam format and strategy', 'Getting started', 3],
      ['ui', 'Workspace and interface', 'Getting started', 2],
      ['conn', 'Live connections and extracts', '1 · Connecting to & preparing data', 2],
    ]);
    expect(cardCount(pack!)).toBe(7);
    // Ids come from the question, so a second import gives the same ones.
    expect(importHtmlDeck(html).pack?.subtopics[0]?.cards.map((c) => c.id)).toEqual(pack?.subtopics[0]?.cards.map((c) => c.id));
    expect(importHtmlDeck('<script>const CARDS = [];</script>').issues[0]?.message).toMatch(/no "const DECKS/);
  });

  it('CSV and TSV: delimiter, quotes, header and subtopic column', () => {
    expect(parseDelimited('a,"b, ""c"""\n"multi\nline",d\n')).toEqual([['a', 'b, "c"'], ['multi\nline', 'd']]);
    const tsv = importDelimited('front\tback\tdeck\nQ1\tA1\tBasics\nQ2\tA2\tBasics\nQ3\tA3\tMore\nlonely\n', 'My cards');
    expect(tsv.pack?.subtopics.map((s) => [s.id, s.cards.length])).toEqual([['basics', 2], ['more', 1]]);
    expect(tsv.issues.map((i) => i.message)).toEqual(['row skipped: needs a front and a back']);
    const csv = importDelimited('What is 2+2?;4\n', 'Maths');
    expect(csv.pack?.subtopics).toEqual([{ id: 'maths', title: 'Maths', cards: [{ id: expect.stringMatching(/^c-/), front: 'What is 2+2?', back: '4' }] }]);
  });

  it('pack zip files round-trip', () => {
    const { pack } = parsePack(packFiles(), 'flashcards/pandas-basics');
    expect(packFromZip(packToZip(pack!)).pack).toEqual(pack);
    const images = { 'mask.png': new Uint8Array([1, 2, 3]) };
    expect(packFromZip(packToZip(pack!, images)).images).toEqual(images);
    expect(packFromZip(new Uint8Array([1, 2, 3])).issues[0]?.message).toBe('not a zip file');
  });
});
