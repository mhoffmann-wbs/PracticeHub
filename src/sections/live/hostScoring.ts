import { leaderboard, rankings, scoreLiveQuestion, totalOf } from '../../content/quiz/live';
import { isScorable, type Answer, type ItemQuestion, type QuizItem, type QuizKey } from '../../content/quiz/model';
import { scoreQuiz } from '../../content/quiz/scoring';
import type { LiveSession } from '../../data/liveModel';
import type { LiveAttempt, ResultWrite, ScoreWrite } from '../../data/liveSessions';
import type { LiveResponseDoc, LiveScore, Participant } from '../../data/schemas';

// What the host's browser writes: a question's results and everyone's scores when it leaves the
// question, and each participant's history entry at the end. Plain functions, so they're tested
// without Firestore.

export const questionOf = (item: QuizItem, id: string | null): ItemQuestion | undefined => item.questions.find((q) => q.id === id);

/** A question's time limit: its own, or the session's; info slides have none. */
export const timeFor = (q: ItemQuestion | undefined, s: LiveSession): number | null => (!q || q.type === 'info' ? null : (q.time ?? s.settings.timePerQuestion));

const players = (participants: readonly Participant[]) => Object.fromEntries(participants.map((p) => [p.uid, { name: p.displayName, anonymous: p.anonymous, guest: p.guest }]));

/** Scores the session's current question and updates everyone's totals, ranks and the leaderboard. */
export function scoreCurrentQuestion(
  item: QuizItem,
  key: QuizKey,
  s: LiveSession,
  participants: readonly Participant[],
  responses: readonly LiveResponseDoc[],
  scores: Readonly<Record<string, LiveScore>>,
): { results: Record<string, ResultWrite>; scores: Record<string, ScoreWrite> } {
  const q = questionOf(item, s.questionId);
  if (!q || q.type === 'info') return { results: {}, scores: {} };
  const timeSec = s.questionTimeSec ?? s.settings.timePerQuestion;
  const openedAt = s.questionOpenedAt ?? 0;
  const scored = scoreLiveQuestion(
    q,
    key.questions[q.id],
    responses.filter((r) => r.questionId === q.id).map((r) => ({ uid: r.uid, answer: r.answer, answeredAt: r.answeredAt ?? openedAt + timeSec * 1000 })),
    { openedAt, timeSec, speedPoints: s.settings.speedPoints },
  );
  const scorable = isScorable(q) && key.questions[q.id] !== undefined;

  const points: Record<string, Record<string, number>> = {};
  const correct: Record<string, Record<string, boolean>> = {};
  for (const p of participants) {
    const before = scores[p.uid];
    points[p.uid] = { ...before?.points, ...(scorable ? { [q.id]: scored.points[p.uid] ?? 0 } : {}) };
    correct[p.uid] = { ...before?.correct, ...(scorable ? { [q.id]: scored.correct[p.uid] ?? false } : {}) };
  }
  const totals = Object.fromEntries(Object.entries(points).map(([uid, p]) => [uid, totalOf(p)]));
  const ranks = rankings(totals);

  return {
    results: {
      [q.id]: {
        stats: scored.stats,
        key: key.questions[q.id] ?? null,
        participants: participants.length,
        leaderboard: s.settings.leaderboard ? leaderboard(totals, players(participants)) : null,
      },
    },
    scores: Object.fromEntries(participants.map((p) => [p.uid, { points: points[p.uid]!, correct: correct[p.uid]!, total: totals[p.uid]!, rank: ranks[p.uid]! }])),
  };
}

/** Every participant's attempt (mode live): their answers scored like a quiz, plus live points and rank. */
export function liveAttempts(
  item: QuizItem,
  key: QuizKey,
  s: LiveSession,
  participants: readonly Participant[],
  responses: readonly LiveResponseDoc[],
  scores: Readonly<Record<string, Pick<LiveScore, 'total'>>>,
): LiveAttempt[] {
  const played: QuizItem = { ...item, questions: s.questionIds.flatMap((id) => questionOf(item, id) ?? []) };
  const totals = Object.fromEntries(participants.map((p) => [p.uid, scores[p.uid]?.total ?? 0]));
  const ranks = rankings(totals);
  return participants.map((p) => {
    const answers: Record<string, Answer> = Object.fromEntries(responses.filter((r) => r.uid === p.uid).map((r) => [r.questionId, r.answer]));
    const result = scoreQuiz(played, key, answers);
    return {
      uid: p.uid,
      contentKey: s.contentKey,
      title: s.title,
      answers,
      results: result.results,
      points: result.points,
      maxPoints: result.maxPoints,
      percent: result.percent,
      answered: result.answered,
      answerable: result.answerable,
      livePoints: totals[p.uid]!,
      rank: ranks[p.uid]!,
    };
  });
}
