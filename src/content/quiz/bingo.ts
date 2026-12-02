import type { Answer, ItemQuestion, KeyEntry } from './model.ts';
import { normalizeText } from './scoring.ts';

// Bingo (docs/plan/32-bingo.md): every student gets a card of possible answers and taps the one
// that answers the question. A tap is stored as the cell's text; the host's browser turns it back
// into an ordinary answer (option id or number) before scoring, so points, statistics and
// history work as in any live quiz. Pure.

export const CARD_SIZES = [4, 5] as const;
export type CardSize = (typeof CARD_SIZES)[number];

/** What a student sends when the answer isn't on their card. */
export const NOT_ON_CARD = '∅';

/** Questions bingo can play: single choice with one right option, and numbers. */
export const bingoQuestion = (q: ItemQuestion, key: KeyEntry | undefined) =>
  (q.type === 'single' && !q.poll && key?.correct?.length === 1) || (q.type === 'number' && key?.answer !== undefined);

/** Questions bingo can play, as far as the quiz shows without the key (for the start dialog). */
export const maybeBingo = (q: ItemQuestion) => (q.type === 'single' && !q.poll) || q.type === 'number';

/** The text of a question's right answer on a card. */
export function rightText(q: ItemQuestion, key: KeyEntry | undefined): string | undefined {
  if (q.type === 'single') return q.options.find((o) => o.id === key?.correct?.[0])?.text;
  if (q.type === 'number' && key?.answer !== undefined) return String(key.answer);
  return undefined;
}

/** Wrong answers that make good distractors (a single-choice question's other options). */
export const wrongTexts = (q: ItemQuestion, key: KeyEntry | undefined) => (q.type === 'single' ? q.options.filter((o) => !key?.correct?.includes(o.id)).map((o) => o.text) : []);

const shuffle = <T,>(list: readonly T[], random: () => number): T[] => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
};

/** Index of the free centre cell of a 5×5 card, or -1. */
export const freeCell = (size: number) => (size === 5 ? 12 : -1);

/**
 * A card: right answers (all of them if they fit, else a random part, so "not on my card" is
 * sometimes right), filled with distractors, shuffled; a 5×5 card has a free centre. Empty cells
 * ("") are free: the centre, and the rest of the card when a short quiz can't fill it.
 */
export function makeCard(rights: readonly string[], distractors: readonly string[], size: CardSize, random: () => number = Math.random): string[] {
  const cells = size * size - (freeCell(size) >= 0 ? 1 : 0);
  const uniqueRights = [...new Set(rights)];
  const fromRights = uniqueRights.length >= cells ? shuffle(uniqueRights, random).slice(0, Math.max(1, Math.round(cells * 0.75))) : uniqueRights;
  const others = shuffle(
    [...new Set(distractors)].filter((d) => !uniqueRights.includes(d)),
    random,
  );
  const restRights = shuffle(
    uniqueRights.filter((r) => !fromRights.includes(r)),
    random,
  );
  const fill = [...others, ...restRights].slice(0, cells - fromRights.length);
  const chosen = shuffle([...fromRights, ...fill, ...Array<string>(Math.max(0, cells - fromRights.length - fill.length)).fill('')], random);
  if (freeCell(size) >= 0) chosen.splice(freeCell(size), 0, '');
  return chosen;
}

const same = (a: string, b: string) => normalizeText(a) === normalizeText(b);

/**
 * A tap as an ordinary answer: the option id or number the cell stands for; "not on my card"
 * counts as the right answer when it isn't on the card (and as no answer otherwise).
 */
export function tapToAnswer(q: ItemQuestion, key: KeyEntry | undefined, card: readonly string[], tap: Answer): Answer {
  if (typeof tap !== 'string') return null;
  const right = rightText(q, key);
  if (tap === NOT_ON_CARD) {
    if (right === undefined || card.some((c) => c && same(c, right))) return null;
    return q.type === 'number' ? (key?.answer ?? null) : (key?.correct?.[0] ?? null);
  }
  if (q.type === 'single') return q.options.find((o) => same(o.text, tap))?.id ?? '';
  if (q.type === 'number') return Number.isFinite(Number(tap)) ? Number(tap) : null;
  return null;
}

/** The cell a right tap marks (undefined for "not on my card" or a wrong tap). */
export function markedBy(q: ItemQuestion, key: KeyEntry | undefined, card: readonly string[], tap: Answer): number | undefined {
  const right = rightText(q, key);
  if (typeof tap !== 'string' || tap === NOT_ON_CARD || right === undefined || !same(tap, right)) return undefined;
  const index = card.findIndex((c) => c && same(c, tap));
  return index >= 0 ? index : undefined;
}

/** Complete rows, columns and diagonals (empty cells are free and count as marked). */
export function bingoLines(marked: readonly number[], size: number, cells: readonly string[] = []): number {
  const on = new Set([...marked, freeCell(size), ...cells.flatMap((c, i) => (c === '' ? [i] : []))]);
  const line = (cells: number[]) => cells.every((c) => on.has(c));
  const range = Array.from({ length: size }, (_, i) => i);
  let lines = 0;
  for (const r of range) if (line(range.map((c) => r * size + c))) lines++;
  for (const c of range) if (line(range.map((r) => r * size + c))) lines++;
  if (line(range.map((i) => i * size + i))) lines++;
  if (line(range.map((i) => i * size + (size - 1 - i)))) lines++;
  return lines;
}

/** A student who reached a bingo, with the question it happened at and the lines then. */
export interface BingoWinner {
  uid: string;
  questionId: string;
  lines: number;
}

export interface BingoState {
  size: CardSize;
  /** In the order they happened; a student appears again when they complete more lines. */
  winners: BingoWinner[];
}
