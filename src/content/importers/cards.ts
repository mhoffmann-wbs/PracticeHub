import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { z } from 'zod';
import { DEFAULT_NEW_PER_DAY, sanitizeCardId, type Card, type Pack, type PrepGrouping, type Subtopic } from '../cards/model.ts';
import { IMAGES_DIR, isImageName } from '../cards/images.ts';
import { parsePack } from '../cards/parse.ts';
import { serializePack } from '../cards/serialize.ts';
import type { Issue } from '../issues.ts';
import { plainTitle } from './blueprint.ts';
import { slugify } from '../markdown.ts';

export type { PrepGrouping } from '../cards/model.ts';

// Flashcard importers (docs/plan/09-flashcards.md): each turns an existing format into a pack
// draft for the editor. Imported packs start hidden until an instructor makes them public.

export interface ImportResult {
  pack?: Pack;
  /** Images of an imported pack folder (a zip), by name in images/. */
  images?: Record<string, Uint8Array>;
  /** Problems worth showing (skipped rows, unreadable files). */
  issues: Issue[];
}

/** A new pack's metadata; courses and topics are chosen in the editor. */
export function draftPack(title: string, subtopics: Subtopic[], intro = ''): Pack {
  return {
    meta: {
      id: slugify(title) || 'flashcards',
      title: title.trim() || 'Flashcards',
      courses: [],
      topics: [],
      visibility: 'hidden',
      authors: [],
      newPerDay: DEFAULT_NEW_PER_DAY,
      subtopics: subtopics.map(({ id, title: t, group }) => ({ id, title: t, ...(group ? { group } : {}) })),
    },
    intro,
    subtopics,
  };
}

/** FNV-1a of the normalised text as a card id, so importing the same cards again gives the same ids. */
export function hashCardId(text: string, taken: Set<string>): string {
  const normalised = text.trim().replace(/\s+/g, ' ').toLowerCase();
  let h = 0x811c9dc5;
  for (let i = 0; i < normalised.length; i++) {
    h ^= normalised.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  let id = `c-${(h >>> 0).toString(36).padStart(6, '0').slice(-6)}`;
  for (let n = 2; taken.has(id); n++) id = `${id.replace(/-\d+$/, '')}-${n}`;
  taken.add(id);
  return id;
}

/** Subtopic ids are content ids: kebab-case, unique. */
function subtopicId(name: string, taken: Set<string>): string {
  const base = slugify(name) || 'cards';
  let id = base;
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
  taken.add(id);
  return id;
}

// ---- Prep-app JSON: [{ id, objectiveId, front, back, code?, output?, raises? }] ----

// The apps name a card's place in the exam guide differently: objectiveId (CLF-C02, PCEP), objectives
// (Tableau-DF) or areas (LE-010); the first one counts. PCEP's code cards add the code, what it prints
// and the exception it raises.
const prepCardSchema = z
  .object({
    id: z.string(),
    front: z.string(),
    back: z.string(),
    objectiveId: z.string().optional(),
    objectives: z.array(z.string()).optional(),
    areas: z.array(z.string()).optional(),
    code: z.string().optional(),
    output: z.string().optional(),
    raises: z.string().optional(),
    language: z.string().optional(),
  })
  .transform(({ objectiveId, objectives, areas, ...card }) => ({ ...card, objective: objectiveId ?? objectives?.[0] ?? areas?.[0] }))
  .refine((card) => card.objective !== undefined);
type PrepCard = z.output<typeof prepCardSchema>;

const fence = (code: string, lang = '') => {
  const ticks = code.includes('```') ? '~~~~' : '```';
  return `${ticks}${lang}\n${code.replace(/\n$/, '')}\n${ticks}`;
};

/** Markdown that shows `text` as it is: markup characters and typographic replacements ((c) → ©, -- → –) escaped. */
function escapeMarkdown(text: string): string {
  return text
    .replace(/\\(?=[!-/:-@[-`{-~])/g, '\\\\')
    .replace(/[*~[`]/g, '\\$&')
    .replace(/(?<![\p{L}\p{N}])_|_(?![\p{L}\p{N}])/gu, '\\_')
    .replace(/<(?=[A-Za-z/!?])/g, '\\<')
    .replace(/&(?=#?\w+;)/g, '\\&')
    .replace(/\((c|r|tm|p)\)/gi, '\\($1)')
    .replace(/-(?=-)|(?<=\+)-/g, '\\-')
    .replace(/^(#|>|[-+](?=\s|$))/, '\\$1')
    .replace(/^(\d+)([.)])(?=\s|$)/, '$1\\$2');
}

/**
 * The prep apps' text is plain text with `code` spans, shown with its line breaks. As Markdown:
 * everything outside the code spans escaped, paragraphs kept, single line breaks as hard breaks.
 */
export function plainToMarkdown(text: string): string {
  const line = (l: string) =>
    l
      .trim()
      .split(/(`[^`]+`)/)
      .map((part, i) => (i % 2 ? part : escapeMarkdown(part)))
      .join('');
  return text
    .trim()
    .split(/\n\s*\n/)
    .map((p) => p.split('\n').map(line).filter(Boolean).join('\\\n'))
    .join('\n\n');
}

/** The code under the question; the prep apps' code is Python unless a card says otherwise. */
const prepFront = (card: PrepCard) => (card.code === undefined ? plainToMarkdown(card.front) : `${plainToMarkdown(card.front)}\n\n${fence(card.code, card.language ?? 'python')}`);

/** What the code prints and raises above the explanation. */
function prepBack(card: PrepCard): string {
  const parts: string[] = [];
  if (card.output) parts.push(`**Output**\n\n${fence(card.output)}`);
  else if (card.output !== undefined && !card.raises) parts.push('**Output:** nothing');
  if (card.raises) parts.push(card.output ? `Then it raises \`${card.raises}\`.` : `**Raises** \`${card.raises}\``);
  return [...parts, plainToMarkdown(card.back)].join('\n\n');
}

const parentOf = (id: string) => (id.includes('.') ? id.slice(0, id.lastIndexOf('.')) : undefined);

/** "2.2.1" with its title from the blueprint: "2.2.1 Create condition-controlled loops using while". */
const titled = (id: string, titles: ReadonlyMap<string, string>) => {
  const title = titles.get(id);
  return title ? `${id} ${plainTitle(title)}` : id;
};

/**
 * One or more prep-app files (e.g. 1.1.json, 1.2.json) into one pack. `titles` (from the app's
 * blueprint.ts, see blueprint.ts) name the subtopics and groups; without them they're the ids.
 */
export function importPrepJson(
  files: readonly { name: string; text: string }[],
  title: string,
  grouping: PrepGrouping = 'objective',
  titles: ReadonlyMap<string, string> = new Map(),
): ImportResult {
  const issues: Issue[] = [];
  const byObjective = new Map<string, Card[]>();
  const cardIds = new Set<string>();
  for (const file of files) {
    let json: unknown;
    try {
      json = JSON.parse(file.text);
    } catch {
      issues.push({ severity: 'error', file: file.name, message: 'not valid JSON' });
      continue;
    }
    if (!Array.isArray(json)) {
      issues.push({ severity: 'error', file: file.name, message: 'expected a list of cards [{ id, objectiveId, front, back }]' });
      continue;
    }
    json.forEach((raw, i) => {
      const card = prepCardSchema.safeParse(raw);
      if (!card.success) return issues.push({ severity: 'warning', file: file.name, message: `card ${i + 1} skipped: needs id, objectiveId, front and back` });
      let id = sanitizeCardId(card.data.id);
      for (let n = 2; cardIds.has(id); n++) id = `${sanitizeCardId(card.data.id)}-${n}`;
      cardIds.add(id);
      const objective = card.data.objective!;
      // Per task: "1.1.2" goes into "1.1" (ids without a dot stay as they are).
      const key = grouping === 'task' ? (parentOf(objective) ?? objective) : objective;
      const list = byObjective.get(key) ?? [];
      list.push({ id, front: prepFront(card.data), back: prepBack(card.data) });
      byObjective.set(key, list);
    });
  }
  if (!byObjective.size) return { issues: issues.length ? issues : [{ severity: 'error', file: files[0]?.name ?? 'import', message: 'no cards found' }] };
  const taken = new Set<string>();
  const subtopics = [...byObjective.entries()]
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
    .map(([objective, cards]): Subtopic => {
      // "1.1.2" belongs to "1.1": the group, as in the exam guide's domains and tasks.
      const parent = parentOf(objective);
      return { id: subtopicId(objective, taken), title: titled(objective, titles), ...(parent ? { group: titled(parent, titles) } : {}), cards };
    });
  return { pack: draftPack(title, subtopics), issues };
}

// ---- Single-page HTML apps: const GROUPS = [...], DECKS = [...], CARDS = [...] ----

/**
 * The text of `const NAME = [...]`, found by bracket matching that skips strings and comments.
 * The script is never executed.
 */
export function arrayLiteral(source: string, name: string): string | undefined {
  const start = new RegExp(`\\b(?:const|let|var)\\s+${name}\\s*=\\s*\\[`).exec(source);
  if (!start) return undefined;
  let depth = 0;
  let quote: string | null = null;
  for (let i = start.index + start[0].length - 1; i < source.length; i++) {
    const ch = source[i]!;
    if (quote) {
      if (ch === '\\') i++;
      else if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'" || ch === '`') quote = ch;
    else if (ch === '/' && source[i + 1] === '/') i = source.indexOf('\n', i) === -1 ? source.length : source.indexOf('\n', i);
    else if (ch === '/' && source[i + 1] === '*') i = source.indexOf('*/', i + 2) + 1;
    else if (ch === '[') depth++;
    else if (ch === ']' && --depth === 0) return source.slice(start.index + start[0].length - 1, i + 1);
  }
  return undefined;
}

/** JavaScript array literal of plain data → JSON: trailing commas removed (outside strings). */
function looseJson(literal: string): unknown {
  let out = '';
  let quote: string | null = null;
  for (let i = 0; i < literal.length; i++) {
    const ch = literal[i]!;
    if (quote) {
      out += ch;
      if (ch === '\\') out += literal[++i] ?? '';
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"') quote = ch;
    if (ch === ',' && /^\s*[\]}]/.test(literal.slice(i + 1))) continue;
    out += ch;
  }
  return JSON.parse(out);
}

const groupSchema = z.object({ name: z.string(), decks: z.array(z.string()) });
const deckSchema = z.object({ id: z.string(), name: z.string() });
const htmlCardSchema = z.tuple([z.string(), z.string(), z.string()]).rest(z.unknown());

const listItem = /^(?:[-*+]|\d+[.)])\s/;

/**
 * The apps' card text is Markdown-like: **bold**, *italic*, `code` and "- " lists, plus Tableau
 * field pills ([[discrete]], {{continuous}}), here code spans. Every line break shows, so lines
 * that aren't list items end in hard breaks.
 */
export function deckMarkdown(text: string): string {
  return text
    .trim()
    .replace(/\[\[([^\]]+)\]\]|\{\{([^}]+)\}\}/g, (_, discrete?: string, continuous?: string) => `\`${discrete ?? continuous}\``)
    .split(/\n\s*\n/)
    .map((p) => {
      const lines = p.split('\n').map((l) => l.trim());
      return lines.map((l, i) => (i + 1 < lines.length && !listItem.test(lines[i + 1]!) ? `${l}\\` : l)).join('\n');
    })
    .join('\n\n');
}

export function importHtmlDeck(html: string, fileName = 'index.html'): ImportResult {
  const fail = (message: string): ImportResult => ({ issues: [{ severity: 'error', file: fileName, message }] });
  const literals = { groups: arrayLiteral(html, 'GROUPS'), decks: arrayLiteral(html, 'DECKS'), cards: arrayLiteral(html, 'CARDS') };
  if (!literals.decks || !literals.cards) return fail('no "const DECKS = [...]" and "const CARDS = [...]" found');
  let groups: z.infer<typeof groupSchema>[];
  let decks: z.infer<typeof deckSchema>[];
  let rows: unknown[];
  try {
    groups = literals.groups ? z.array(groupSchema).parse(looseJson(literals.groups)) : [];
    decks = z.array(deckSchema).parse(looseJson(literals.decks));
    rows = z.array(z.unknown()).parse(looseJson(literals.cards));
  } catch {
    return fail('the GROUPS, DECKS or CARDS lists are not plain data');
  }

  const issues: Issue[] = [];
  const groupOf = new Map(groups.flatMap((g) => g.decks.map((d) => [d, g.name] as const)));
  const cardIds = new Set<string>();
  const subtopicIds = new Set<string>();
  const subtopics = new Map<string, Subtopic>(
    decks.map((d) => [d.id, { id: subtopicId(d.id, subtopicIds), title: d.name, ...(groupOf.get(d.id) ? { group: groupOf.get(d.id) } : {}), cards: [] }]),
  );
  rows.forEach((raw, i) => {
    const row = htmlCardSchema.safeParse(raw);
    const subtopic = row.success ? subtopics.get(row.data[0]) : undefined;
    if (!row.success || !subtopic) return issues.push({ severity: 'warning', file: fileName, message: `card ${i + 1} skipped: unknown deck or not [deck, question, answer]` });
    subtopic.cards.push({ id: hashCardId(row.data[1], cardIds), front: deckMarkdown(row.data[1]), back: deckMarkdown(row.data[2]) });
  });
  const title = /<title>([^<]*)<\/title>/i.exec(html)?.[1]?.trim() ?? 'Flashcards';
  const used = [...subtopics.values()].filter((s) => s.cards.length);
  if (!used.length) return { issues: [...issues, { severity: 'error', file: fileName, message: 'no cards found' }] };
  return { pack: draftPack(title, used), issues };
}

// ---- CSV / TSV (Anki, Quizlet): front, back[, subtopic] ----

/** Rows of a delimited text; quotes as in RFC 4180. The delimiter is the most common of tab, semicolon, comma in the first line. */
export function parseDelimited(text: string): string[][] {
  const firstLine = text.split('\n', 1)[0] ?? '';
  const delimiter = ['\t', ';', ','].map((d) => [d, firstLine.split(d).length] as const).sort((a, b) => b[1] - a[1])[0]![0];
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') cell += text[++i];
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === '') quoted = true;
    else if (ch === delimiter) {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  if (cell || row.length) rows.push([...row, cell]);
  return rows.filter((r) => r.some((c) => c.trim()));
}

const HEADER = new Set(['front', 'back', 'question', 'answer', 'term', 'definition', 'subtopic', 'deck', 'topic']);

export function importDelimited(text: string, title: string, fileName = 'cards.csv'): ImportResult {
  const rows = parseDelimited(text.replace(/^\uFEFF/, ''));
  const issues: Issue[] = [];
  if (rows[0] && rows[0].every((c) => HEADER.has(c.trim().toLowerCase()))) rows.shift();
  const cardIds = new Set<string>();
  const subtopicIds = new Set<string>();
  const subtopics = new Map<string, Subtopic>();
  rows.forEach((cells, i) => {
    const [front = '', back = '', group = ''] = cells.map((c) => c.trim());
    if (!front || !back) return issues.push({ severity: 'warning', file: fileName, line: i + 1, message: 'row skipped: needs a front and a back' });
    const name = group || title || 'Cards';
    if (!subtopics.has(name)) subtopics.set(name, { id: subtopicId(name, subtopicIds), title: name, cards: [] });
    subtopics.get(name)!.cards.push({ id: hashCardId(front, cardIds), front, back });
  });
  if (!subtopics.size) return { issues: [...issues, { severity: 'error', file: fileName, message: 'no cards found (expected rows of front, back and optionally a subtopic)' }] };
  return { pack: draftPack(title, [...subtopics.values()]), issues };
}

// ---- Pack files: a zip of the pack folder ----

/** The pack's folder as a zip (pack.md, one file per subtopic and its images, in a folder named after the pack). */
export function packToZip(pack: Pack, images: Readonly<Record<string, Uint8Array>> = {}): Uint8Array {
  // fflate tells files from folders with `instanceof Uint8Array`: copy into this realm's array
  // (the text encoder's may come from another one, e.g. in tests).
  const id = pack.meta.id || 'flashcards';
  return zipSync({
    ...Object.fromEntries(serializePack(pack).map((f) => [`${id}/${f.path}`, new Uint8Array(strToU8(f.text))])),
    ...Object.fromEntries(Object.entries(images).map(([name, bytes]) => [`${id}/${IMAGES_DIR}/${name}`, [new Uint8Array(bytes), { level: 0 }] as const])),
  });
}

export function packFromZip(bytes: Uint8Array, fileName = 'pack.zip'): ImportResult {
  let entries: Record<string, Uint8Array>;
  try {
    entries = unzipSync(bytes);
  } catch {
    return { issues: [{ severity: 'error', file: fileName, message: 'not a zip file' }] };
  }
  const packPath = Object.keys(entries).find((p) => p === 'pack.md' || p.endsWith('/pack.md'));
  if (!packPath) return { issues: [{ severity: 'error', file: fileName, message: 'no pack.md in the zip' }] };
  const dir = packPath.slice(0, -'pack.md'.length).replace(/\/$/, '');
  const files = Object.entries(entries)
    .filter(([p]) => p.endsWith('.md') && p.startsWith(dir))
    .map(([path, data]) => ({ path, text: strFromU8(data).replace(/\r\n?/g, '\n') }));
  const imageDir = dir ? `${dir}/${IMAGES_DIR}/` : `${IMAGES_DIR}/`;
  const images = Object.fromEntries(
    Object.entries(entries)
      .filter(([p]) => p.startsWith(imageDir) && isImageName(p.slice(imageDir.length)))
      .map(([p, data]) => [p.slice(imageDir.length), data]),
  );
  // Drafts: the folder name doesn't have to match the id (zips get renamed).
  const parsed = parsePack(files, dir, { draft: true });
  return { pack: parsed.pack, issues: parsed.issues, ...(Object.keys(images).length ? { images } : {}) };
}
