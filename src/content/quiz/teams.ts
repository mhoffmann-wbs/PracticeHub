import { isScorable, type Answer, type ItemQuestion, type KeyEntry } from './model.ts';
import { normalizeText, scoreQuestion } from './scoring.ts';

// Teams in live games (docs/plan/27-game-foundation.md): who is in which team, a team's answer
// (the majority of its members), and team points. Pure, so the host's browser and tests share it.

export interface Team {
  id: string;
  name: string;
  /** One of TEAM_COLORS (a token name, so it follows light and dark mode). */
  color: TeamColor;
}

export const TEAM_COLORS = ['blue', 'orange', 'green', 'purple'] as const;
export type TeamColor = (typeof TEAM_COLORS)[number];

/** Team names to start from; the host can rename them. */
export const TEAM_NAMES = ['Pandas', 'Lambdas', 'Kernels', 'Tensors'] as const;
export const MIN_TEAMS = 2;
export const MAX_TEAMS = 4;

/** Points a team gets when its majority is right. */
export const TEAM_POINTS = 1000;

export const defaultTeams = (count: number): Team[] =>
  Array.from({ length: Math.min(MAX_TEAMS, Math.max(MIN_TEAMS, count)) }, (_, i) => ({ id: `t${i + 1}`, name: TEAM_NAMES[i]!, color: TEAM_COLORS[i]! }));

/** Shuffles players into teams of (nearly) equal size. */
export function shuffleTeams(uids: readonly string[], teams: readonly Team[], random: () => number = Math.random): Record<string, string> {
  const order = [...uids];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  return Object.fromEntries(order.map((uid, i) => [uid, teams[i % teams.length]!.id]));
}

/** Puts players without a (known) team into the smallest teams; returns only the new assignments. */
export function placeLatecomers(uids: readonly string[], teams: readonly Team[], teamOf: Readonly<Record<string, string>>): Record<string, string> {
  if (!teams.length) return {};
  const ids = new Set(teams.map((t) => t.id));
  const sizes = new Map(teams.map((t) => [t.id, 0]));
  for (const uid of uids) if (ids.has(teamOf[uid] ?? '')) sizes.set(teamOf[uid]!, sizes.get(teamOf[uid]!)! + 1);
  const placed: Record<string, string> = {};
  for (const uid of uids) {
    if (ids.has(teamOf[uid] ?? '')) continue;
    const smallest = [...sizes].sort((a, b) => a[1] - b[1])[0]![0];
    placed[uid] = smallest;
    sizes.set(smallest, sizes.get(smallest)! + 1);
  }
  return placed;
}

/** Answers that count as the same vote: option sets in any order, typed text folded, numbers as they are. */
export function voteKey(q: ItemQuestion, answer: Answer): string | null {
  if (answer === null) return null;
  if (typeof answer === 'number') return `n:${answer}`;
  if (typeof answer === 'string') return q.type === 'single' ? `o:${answer}` : `t:${normalizeText(answer)}`;
  // Ranking keeps its order; option sets don't.
  return q.type === 'rank' ? `r:${answer.join(',')}` : `o:${[...answer].sort().join(',')}`;
}

export interface TeamVotes {
  /** Vote key → how many members gave it. */
  counts: Record<string, number>;
  /** Members who answered. */
  answered: number;
  members: number;
}

/** How a team's members voted on a question. */
export function teamVotes(q: ItemQuestion, responses: readonly { uid: string; answer: Answer }[], members: readonly string[]): TeamVotes {
  const inTeam = new Set(members);
  const counts: Record<string, number> = {};
  let answered = 0;
  for (const r of responses) {
    if (!inTeam.has(r.uid)) continue;
    const k = voteKey(q, r.answer);
    if (k === null) continue;
    answered++;
    counts[k] = (counts[k] ?? 0) + 1;
  }
  return { counts, answered, members: members.length };
}

/** The vote with the most members, or null when nobody voted or the top is tied. */
export function majority(votes: TeamVotes): string | null {
  const sorted = Object.entries(votes.counts).sort((a, b) => b[1] - a[1]);
  if (!sorted.length || (sorted[1] && sorted[1][1] === sorted[0]![1])) return null;
  return sorted[0]![0];
}

export interface TeamRound {
  /** The majority's vote key, or null (tie, nobody answered). */
  vote: string | null;
  correct: boolean;
  answered: number;
  members: number;
  points: number;
}

/** Each team's result for a question: its majority, right or wrong (ties and silence are wrong), and points. */
export function scoreTeams(
  q: ItemQuestion,
  key: KeyEntry | undefined,
  responses: readonly { uid: string; answer: Answer }[],
  teams: readonly Team[],
  teamOf: Readonly<Record<string, string>>,
): Record<string, TeamRound> {
  const scorable = isScorable(q) && key !== undefined;
  return Object.fromEntries(
    teams.map((team) => {
      const members = Object.keys(teamOf).filter((uid) => teamOf[uid] === team.id);
      const votes = teamVotes(q, responses, members);
      const vote = majority(votes);
      // A member's answer with the majority's vote stands for the team's answer.
      const answer = vote === null ? undefined : responses.find((r) => members.includes(r.uid) && voteKey(q, r.answer) === vote)?.answer;
      const correct = scorable && answer !== undefined && scoreQuestion(q, key, answer).correct === true;
      return [team.id, { vote, correct, answered: votes.answered, members: votes.members, points: correct ? TEAM_POINTS : 0 }];
    }),
  );
}

/** Teams by total points; equal totals share a rank. */
export function teamRanks(scores: Readonly<Record<string, number>>, teams: readonly Team[]): Record<string, number> {
  const sorted = teams.map((t) => [t.id, scores[t.id] ?? 0] as const).sort((a, b) => b[1] - a[1]);
  const ranks: Record<string, number> = {};
  sorted.forEach(([id, total], i) => {
    const previous = sorted[i - 1];
    ranks[id] = previous && previous[1] === total ? ranks[previous[0]]! : i + 1;
  });
  return ranks;
}
