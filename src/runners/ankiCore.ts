import { strToU8, zipSync } from 'fflate';
import type { SqlJsStatic } from 'sql.js';

// Anki packages (docs/plan/22-anki-export.md): a zip with collection.anki2 (SQLite, Anki's legacy
// schema 11, which every Anki version imports), a "media" file naming the numbered media files,
// and the media. Shared by the SQL worker and Node tests; only type imports from sql.js here.

export interface AnkiNote {
  /** Stable across exports, so importing again updates the note instead of adding a copy. */
  guid: string;
  /** Deck path, Anki style: "PracticeHub::Pack::Subtopic". */
  deck: string;
  /** HTML. */
  front: string;
  back: string;
  tags: string[];
}

export interface AnkiPackage {
  /** Names the note type ("PracticeHub <name>") and seeds the note type's id. */
  name: string;
  notes: AnkiNote[];
  /** Media files by the name the HTML uses. */
  media: Record<string, Uint8Array>;
  /** Creation time (ms); ids are derived from it. */
  now: number;
}

const SCHEMA = `
CREATE TABLE col (id integer primary key, crt integer not null, mod integer not null, scm integer not null, ver integer not null, dty integer not null,
  usn integer not null, ls integer not null, conf text not null, models text not null, decks text not null, dconf text not null, tags text not null);
CREATE TABLE notes (id integer primary key, guid text not null, mid integer not null, mod integer not null, usn integer not null, tags text not null,
  flds text not null, sfld integer not null, csum integer not null, flags integer not null, data text not null);
CREATE TABLE cards (id integer primary key, nid integer not null, did integer not null, ord integer not null, mod integer not null, usn integer not null,
  type integer not null, queue integer not null, due integer not null, ivl integer not null, factor integer not null, reps integer not null,
  lapses integer not null, left integer not null, odue integer not null, odid integer not null, flags integer not null, data text not null);
CREATE TABLE revlog (id integer primary key, cid integer not null, usn integer not null, ease integer not null, ivl integer not null,
  lastIvl integer not null, factor integer not null, time integer not null, type integer not null);
CREATE TABLE graves (usn integer not null, oid integer not null, type integer not null);
CREATE INDEX ix_notes_usn on notes (usn);
CREATE INDEX ix_cards_usn on cards (usn);
CREATE INDEX ix_revlog_usn on revlog (usn);
CREATE INDEX ix_cards_nid on cards (nid);
CREATE INDEX ix_cards_sched on cards (did, queue, due);
CREATE INDEX ix_revlog_cid on revlog (cid);
CREATE INDEX ix_notes_csum on notes (csum);
`;

const CSS = `.card { font-family: system-ui, sans-serif; font-size: 20px; line-height: 1.5; text-align: left; color: black; background: white; }
.nightMode.card { color: #e7e9ec; background: #1a1d21; }
pre { padding: 0.6em 0.8em; border-radius: 6px; background: rgba(127, 127, 127, 0.12); overflow-x: auto; font-size: 0.85em; }
code { font-family: ui-monospace, Menlo, Consolas, monospace; }
img { max-width: 100%; height: auto; }
table { border-collapse: collapse; } td, th { border: 1px solid rgba(127, 127, 127, 0.4); padding: 0.2em 0.5em; }`;

/** A positive id (below 2^53) from text, so the same pack and decks keep their ids. */
export function stableId(text: string): number {
  const h = sha1(strToU8(text));
  // 1e12..9e12: like Anki's millisecond ids, far from the default deck (1).
  return 1_000_000_000_000 + (parseInt(h.slice(0, 12), 16) % 8_000_000_000_000);
}

/** Anki's duplicate check: the first 8 hex digits of the SHA-1 of the first field without HTML. */
const checksum = (text: string) => parseInt(sha1(strToU8(stripHtml(text))).slice(0, 8), 16);

export const stripHtml = (html: string) =>
  html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

/** Builds the .apkg file. */
export function buildAnkiPackage(SQL: SqlJsStatic, pkg: AnkiPackage): Uint8Array {
  const db = new SQL.Database();
  try {
    db.run(SCHEMA);
    const seconds = Math.floor(pkg.now / 1000);
    const modelId = stableId(`practicehub-model:${pkg.name}`);
    const deckNames = [...new Set(pkg.notes.map((n) => n.deck))];
    // Parent decks too, so each level has an entry.
    for (const name of [...deckNames]) {
      const parts = name.split('::');
      for (let i = 1; i < parts.length; i++) {
        const parent = parts.slice(0, i).join('::');
        if (!deckNames.includes(parent)) deckNames.push(parent);
      }
    }
    const deckIds = new Map(deckNames.map((name) => [name, stableId(`practicehub-deck:${name}`)]));
    const firstDeck = deckIds.get(pkg.notes[0]?.deck ?? '') ?? 1;

    const deck = (id: number, name: string) => ({
      collapsed: false,
      conf: 1,
      desc: '',
      dyn: 0,
      extendNew: 10,
      extendRev: 50,
      id,
      lrnToday: [0, 0],
      mod: seconds,
      name,
      newToday: [0, 0],
      revToday: [0, 0],
      timeToday: [0, 0],
      usn: -1,
    });
    const decks = Object.fromEntries([[1, deck(1, 'Default')], ...[...deckIds].map(([name, id]) => [id, deck(id, name)])]);
    const models = {
      [modelId]: {
        id: modelId,
        name: `PracticeHub ${pkg.name}`,
        type: 0,
        mod: seconds,
        usn: -1,
        sortf: 0,
        did: firstDeck,
        tmpls: [{ name: 'Card 1', ord: 0, qfmt: '{{Front}}', afmt: '{{FrontSide}}\n\n<hr id=answer>\n\n{{Back}}', bqfmt: '', bafmt: '', did: null }],
        flds: ['Front', 'Back'].map((name, ord) => ({ name, ord, sticky: false, rtl: false, font: 'Arial', size: 20, media: [] })),
        css: CSS,
        latexPre: '\\documentclass[12pt]{article}\n\\special{papersize=3in,5in}\n\\usepackage[utf8]{inputenc}\n\\usepackage{amssymb,amsmath}\n\\pagestyle{empty}\n\\setlength{\\parindent}{0in}\n\\begin{document}\n',
        latexPost: '\\end{document}',
        req: [[0, 'any', [0]]],
        tags: [],
        vers: [],
      },
    };
    const conf = { activeDecks: [1], curDeck: 1, newSpread: 0, collapseTime: 1200, timeLim: 0, estTimes: true, dueCounts: true, curModel: String(modelId), nextPos: pkg.notes.length + 1, sortType: 'noteFld', sortBackwards: false, addToCur: true };
    const dconf = {
      1: {
        id: 1,
        name: 'Default',
        mod: 0,
        usn: 0,
        maxTaken: 60,
        autoplay: true,
        timer: 0,
        replayq: true,
        new: { bury: true, delays: [1, 10], initialFactor: 2500, ints: [1, 4, 7], order: 1, perDay: 20, separate: true },
        lapse: { delays: [10], leechAction: 0, leechFails: 8, minInt: 1, mult: 0 },
        rev: { bury: true, ease4: 1.3, fuzz: 0.05, ivlFct: 1, maxIvl: 36500, minSpace: 1, perDay: 200 },
      },
    };
    db.run('INSERT INTO col VALUES (1, ?, ?, ?, 11, 0, 0, 0, ?, ?, ?, ?, ?)', [
      seconds,
      pkg.now,
      pkg.now,
      JSON.stringify(conf),
      JSON.stringify(models),
      JSON.stringify(decks),
      JSON.stringify(dconf),
      '{}',
    ]);

    const insertNote = db.prepare('INSERT INTO notes VALUES (?, ?, ?, ?, -1, ?, ?, ?, ?, 0, ?)');
    const insertCard = db.prepare('INSERT INTO cards VALUES (?, ?, ?, 0, ?, -1, 0, 0, ?, 0, 0, 0, 0, 0, 0, 0, 0, ?)');
    pkg.notes.forEach((note, i) => {
      const id = pkg.now + i;
      const tags = note.tags.length ? ` ${note.tags.map((t) => t.replace(/\s+/g, '_')).join(' ')} ` : '';
      insertNote.run([id, note.guid, modelId, seconds, tags, `${note.front}\x1f${note.back}`, stripHtml(note.front), checksum(note.front), '']);
      insertCard.run([id, id, deckIds.get(note.deck)!, seconds, i + 1, '']);
    });
    insertNote.free();
    insertCard.free();

    // fflate tells files from folders with `instanceof Uint8Array`: copy into this realm's arrays.
    const media = Object.entries(pkg.media);
    return zipSync({
      'collection.anki2': new Uint8Array(db.export()),
      media: new Uint8Array(strToU8(JSON.stringify(Object.fromEntries(media.map(([name], i) => [String(i), name]))))),
      ...Object.fromEntries(media.map(([, bytes], i) => [String(i), [new Uint8Array(bytes), { level: 0 }] as const])),
    });
  } finally {
    db.close();
  }
}

/** Anki-style guid: a short base-91-ish string from text (stable). */
export function noteGuid(text: string): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!#$%&()*+,-./:;<=>?@[]^_`{|}~';
  let n = BigInt(`0x${sha1(strToU8(text)).slice(0, 16)}`);
  let out = '';
  while (n > 0n) {
    out = chars[Number(n % 91n)]! + out;
    n /= 91n;
  }
  return out || 'a';
}

/** SHA-1 as hex (synchronous; only for ids and Anki's checksum, not for security). */
export function sha1(bytes: Uint8Array): string {
  const length = bytes.length;
  const words = new Uint32Array((((length + 8) >> 6) + 1) * 16);
  for (let i = 0; i < length; i++) words[i >> 2]! |= bytes[i]! << (24 - (i % 4) * 8);
  words[length >> 2]! |= 0x80 << (24 - (length % 4) * 8);
  words[words.length - 1] = length * 8;
  let [a, b, c, d, e] = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0];
  const w = new Uint32Array(80);
  for (let block = 0; block < words.length; block += 16) {
    for (let t = 0; t < 80; t++) {
      if (t < 16) w[t] = words[block + t]!;
      else {
        const x = w[t - 3]! ^ w[t - 8]! ^ w[t - 14]! ^ w[t - 16]!;
        w[t] = (x << 1) | (x >>> 31);
      }
    }
    let [aa, bb, cc, dd, ee] = [a, b, c, d, e];
    for (let t = 0; t < 80; t++) {
      const f = t < 20 ? (bb & cc) | (~bb & dd) : t < 40 ? bb ^ cc ^ dd : t < 60 ? (bb & cc) | (bb & dd) | (cc & dd) : bb ^ cc ^ dd;
      const k = t < 20 ? 0x5a827999 : t < 40 ? 0x6ed9eba1 : t < 60 ? 0x8f1bbcdc : 0xca62c1d6;
      const temp = (((aa << 5) | (aa >>> 27)) + f + ee + k + w[t]!) >>> 0;
      ee = dd;
      dd = cc;
      cc = ((bb << 30) | (bb >>> 2)) >>> 0;
      bb = aa;
      aa = temp;
    }
    a = (a + aa) >>> 0;
    b = (b + bb) >>> 0;
    c = (c + cc) >>> 0;
    d = (d + dd) >>> 0;
    e = (e + ee) >>> 0;
  }
  return [a, b, c, d, e].map((x) => x.toString(16).padStart(8, '0')).join('');
}
