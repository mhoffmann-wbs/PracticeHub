import { bingoLines, bingoQuestion, makeCard, markedBy, rightText, tapToAnswer, wrongTexts, type BingoState, type CardSize } from '../../content/quiz/bingo';
import type { QuizItem, QuizKey } from '../../content/quiz/model';
import type { LiveSession } from '../../data/liveModel';
import type { LiveResponseDoc } from '../../data/schemas';
import { questionOf } from './hostScoring';

// Bingo on the host's side (docs/plan/32-bingo.md): cards, taps as answers, marks and winners.
// Plain functions, so they're tested without Firestore.

export interface Card {
  cells: string[];
  /** Cells marked by right taps. */
  marked: number[];
}

/** The right answers and distractors of the session's bingo questions. */
export function bingoPool(item: QuizItem, key: QuizKey, s: LiveSession): { rights: string[]; distractors: string[] } {
  const questions = s.questionIds.flatMap((id) => questionOf(item, id) ?? []).filter((q) => bingoQuestion(q, key.questions[q.id]));
  return {
    rights: questions.flatMap((q) => rightText(q, key.questions[q.id]) ?? []),
    distractors: questions.flatMap((q) => wrongTexts(q, key.questions[q.id])),
  };
}

/** New cards for the players who don't have one yet. */
export function newCards(uids: readonly string[], existing: Readonly<Record<string, Card>>, pool: ReturnType<typeof bingoPool>, size: CardSize, random?: () => number): Record<string, Card> {
  return Object.fromEntries(uids.filter((uid) => !existing[uid]).map((uid) => [uid, { cells: makeCard(pool.rights, pool.distractors, size, random), marked: [] }]));
}

/** Responses with each tap turned into the answer it stands for (on that student's card). */
export function tapsAsAnswers(item: QuizItem, key: QuizKey, cards: Readonly<Record<string, Card>>, responses: readonly LiveResponseDoc[]): LiveResponseDoc[] {
  return responses.flatMap((r) => {
    const q = questionOf(item, r.questionId);
    const card = cards[r.uid];
    if (!q || !card) return [];
    const answer = tapToAnswer(q, key.questions[q.id], card.cells, r.answer);
    return answer === null ? [] : [{ ...r, answer }];
  });
}

/**
 * After a question: the cells right taps mark, and who reached a bingo (or more lines than
 * before). Returns only the cards that changed.
 */
export function markQuestion(
  item: QuizItem,
  key: QuizKey,
  s: LiveSession,
  cards: Readonly<Record<string, Card>>,
  responses: readonly LiveResponseDoc[],
): { cards: Record<string, Card>; bingo: BingoState } {
  const q = questionOf(item, s.questionId);
  const size = (s.settings.game?.size ?? 5) as CardSize;
  const before: BingoState = s.game.bingo ?? { size, winners: [] };
  if (!q) return { cards: {}, bingo: before };
  const changed: Record<string, Card> = {};
  const winners = [...before.winners];
  for (const r of responses) {
    if (r.questionId !== q.id || !cards[r.uid]) continue;
    const card = cards[r.uid]!;
    const cell = markedBy(q, key.questions[q.id], card.cells, r.answer);
    if (cell === undefined || card.marked.includes(cell)) continue;
    const marked = [...card.marked, cell];
    changed[r.uid] = { ...card, marked };
    const lines = bingoLines(marked, size, card.cells);
    const had = Math.max(0, ...winners.filter((w) => w.uid === r.uid).map((w) => w.lines));
    if (lines > had) winners.push({ uid: r.uid, questionId: q.id, lines });
  }
  return { cards: changed, bingo: { size, winners } };
}
