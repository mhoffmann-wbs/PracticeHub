import { bossStep, monsterFor, startBoss } from '../../content/quiz/boss';
import { applyQuestion, usesTeams, type GameState } from '../../content/quiz/games';
import { leaderboard, rankings, scoreLiveQuestion, totalOf } from '../../content/quiz/live';
import { raceScores, raceStep, startRace, teamGain } from '../../content/quiz/race';
import { teamRanks, teamVotes, type TeamVotes } from '../../content/quiz/teams';
import { isScorable, type Answer, type ItemQuestion, type QuizItem, type QuizKey } from '../../content/quiz/model';
import { scoreQuestion, scoreQuiz } from '../../content/quiz/scoring';
import type { LiveSession } from '../../data/liveModel';
import type { LiveAttempt, ResultWrite, ScoreWrite } from '../../data/liveSessions';
import type { LiveResponseDoc, LiveScore, Participant } from '../../data/schemas';

// What the host's browser writes: a question's results and everyone's scores when it leaves the
// question, and each participant's history entry at the end. Plain functions, so they're tested
// without Firestore.

export const questionOf = (item: QuizItem, id: string | null): ItemQuestion | undefined => item.questions.find((q) => q.id === id);

/** A question's time limit: its own, or the session's; info slides have none. */
export const timeFor = (q: ItemQuestion | undefined, s: LiveSession): number | null => (!q || q.type === 'info' ? null : (q.time ?? s.settings.timePerQuestion));

/**
 * The session with only present players in teams: someone who left or was removed mustn't count
 * as a team member who didn't answer (team votes, the race). `teamOf` itself stays as it is.
 */
export const withPresentTeams = (s: LiveSession, participants: readonly Participant[]): LiveSession => {
  if (!s.teams.length) return s;
  const present = new Set(participants.map((p) => p.uid));
  return { ...s, teamOf: Object.fromEntries(Object.entries(s.teamOf).filter(([uid]) => present.has(uid))) };
};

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
  // Speed is measured against the question's own limit: extra time ("+ time") mustn't change
  // what earlier answers are worth.
  const timeSec = timeFor(q, s) ?? s.settings.timePerQuestion;
  const openedAt = s.questionOpenedAt ?? 0;
  const scored = scoreLiveQuestion(
    q,
    key.questions[q.id],
    responses.filter((r) => r.questionId === q.id).map((r) => ({ uid: r.uid, answer: r.answer, answeredAt: r.answeredAt ?? openedAt + timeSec * 1000, bet: r.bet })),
    { openedAt, timeSec, speedPoints: s.settings.speedPoints, bets: s.settings.bets },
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

/** The game after the current question (team modes), or undefined when it doesn't change. */
export function gameAfterQuestion(item: QuizItem, key: QuizKey, s: LiveSession, responses: readonly LiveResponseDoc[], participants = 0): GameState | undefined {
  const mode = s.settings.game?.mode;
  const q = questionOf(item, s.questionId);
  const timeSec = timeFor(q, s) ?? s.settings.timePerQuestion;
  const openedAt = s.questionOpenedAt ?? 0;
  const speedOf = (r: LiveResponseDoc) => Math.min(1, Math.max(0, 1 - ((r.answeredAt ?? openedAt + timeSec * 1000) - openedAt) / (timeSec * 1000)));
  const scorableCount = () => s.questionIds.filter((id) => questionOf(item, id) && isScorable(questionOf(item, id)!)).length;
  // The boss fight: every right answer hits the boss.
  if (mode === 'boss') {
    if (!q || !isScorable(q) || !key.questions[q.id]) return undefined;
    const before = s.game.boss ?? startBoss(s.settings.game?.monster ?? monsterFor(item.topics), participants, scorableCount(), s.settings.speedPoints);
    const answers = responses
      .filter((r) => r.questionId === q.id)
      .map((r) => ({ uid: r.uid, correct: scoreQuestion(q, key.questions[q.id], r.answer).correct === true, speed: speedOf(r) }));
    return { ...s.game, boss: bossStep(before, q.id, answers, s.settings.speedPoints) };
  }
  if (!usesTeams(mode) || !q || !s.teams.length) return undefined;
  const own = responses.filter((r) => r.questionId === q.id);
  const game = applyQuestion(mode!, s.game, q, key.questions[q.id], own, s.teams, s.teamOf);
  if (mode !== 'race' || !isScorable(q) || !key.questions[q.id]) return game;
  // The race: each team moves by the share of its members who were right (and how fast).
  const before = s.game.race ?? startRace(s.settings.game?.look ?? 'track', scorableCount());
  const gains = Object.fromEntries(
    s.teams.map((team) => {
      const members = Object.keys(s.teamOf).filter((uid) => s.teamOf[uid] === team.id);
      const results = own
        .filter((r) => members.includes(r.uid))
        .map((r) => ({ correct: scoreQuestion(q, key.questions[q.id], r.answer).correct === true, speed: speedOf(r) }));
      return [team.id, teamGain(results, members.length, s.settings.speedPoints)];
    }),
  );
  const race = raceStep(before, q.id, gains, s.teams);
  return { ...game, race, scores: raceScores(race, s.teams) };
}

/** How each team votes on the open question (for its members' screens). */
export function currentTeamVotes(item: QuizItem, s: LiveSession, responses: readonly LiveResponseDoc[]): Record<string, TeamVotes> {
  const q = questionOf(item, s.questionId);
  if (!usesTeams(s.settings.game?.mode) || !q || q.type === 'info') return {};
  const own = responses.filter((r) => r.questionId === q.id);
  return Object.fromEntries(s.teams.map((t) => [t.id, teamVotes(q, own, Object.keys(s.teamOf).filter((uid) => s.teamOf[uid] === t.id))]));
}

/** Every participant's attempt (mode live): their answers scored like a quiz, plus live points and rank. */
export function liveAttempts(
  item: QuizItem,
  key: QuizKey,
  s: LiveSession,
  participants: readonly Participant[],
  responses: readonly LiveResponseDoc[],
  scores: Readonly<Record<string, Pick<LiveScore, 'total'>>>,
  game: GameState = s.game,
): LiveAttempt[] {
  const played: QuizItem = { ...item, questions: s.questionIds.flatMap((id) => questionOf(item, id) ?? []) };
  const totals = Object.fromEntries(participants.map((p) => [p.uid, scores[p.uid]?.total ?? 0]));
  const ranks = rankings(totals);
  const mode = s.settings.game?.mode;
  const teamRank = usesTeams(mode) ? teamRanks(game.scores, s.teams) : {};
  const boss = game.boss;
  const teamGame = (uid: string) => {
    // The boss fight: the whole class is one side; a player's points are the damage they dealt.
    if (mode === 'boss' && boss) return { game: { mode, team: 'class', teamName: '', teamRank: 1, teamPoints: boss.dealt[uid] ?? 0, won: boss.result === 'won' } };
    const team = s.teams.find((t) => t.id === s.teamOf[uid]);
    if (!mode || !team) return {};
    return { game: { mode, team: team.id, teamName: team.name, teamRank: teamRank[team.id]!, teamPoints: game.scores[team.id] ?? 0, won: teamRank[team.id] === 1 } };
  };
  return participants.map((p) => {
    const own = responses.filter((r) => r.uid === p.uid);
    const answers: Record<string, Answer> = Object.fromEntries(own.map((r) => [r.questionId, r.answer]));
    const bets = s.settings.bets ? Object.fromEntries(own.map((r) => [r.questionId, r.bet ?? 1])) : undefined;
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
      ...(bets ? { bets } : {}),
      ...teamGame(p.uid),
    };
  });
}
