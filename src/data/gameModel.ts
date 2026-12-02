import type { BadgeRule, Badge } from '../content/badgeSchema';
import type { CatalogEntry } from '../content/schema';

// Streaks, XP and badges (docs/plan/13-today-gamification.md) as plain values, kept in
// summaries/{uid}.game and computed in the student's browser. No Firebase here.

export interface Game {
  xp: number;
  /** Local days (YYYY-MM-DD) with at least one practice action, ascending; the most recent DAYS_KEPT. */
  days: string[];
  /** Best streak ever, in days. */
  best: number;
  /** XP earned per item today, for the daily cap ("d" is the day; older entries are dropped). */
  cap: Record<string, { d: string; xp: number }>;
  /** Quiz questions answered per topic: correct (c) of all (n). */
  topics: Record<string, { c: number; n: number }>;
  /** Live sessions taken part in to the end, with the day. */
  live: Record<string, string>;
  /** Earned badges with the time they were first seen as earned (ms). */
  badges: Record<string, number>;
  /** Live games played (step 27), by session id: the mode and whether the player's team won. */
  games: Record<string, GameRecord>;
}

export interface GameRecord {
  /** Game mode. */
  m: string;
  /** Won (the player's team ranked first). */
  w: boolean;
}

export const EMPTY_GAME: Game = { xp: 0, days: [], best: 0, cap: {}, topics: {}, live: {}, badges: {}, games: {} };

/** What a practice action adds; changes of one item are merged while they wait to be written. */
export interface GameChange {
  xp?: number;
  /** A practice action without XP (e.g. answering a question before submitting). */
  practice?: boolean;
  topics?: Record<string, { c: number; n: number }>;
  /** Live sessions taken part in to the end. */
  live?: string[];
  /** Live games played to the end, by session id. */
  games?: Record<string, GameRecord>;
}

export const XP = {
  /** Per answered question, plus `correct` when it was right. */
  answer: 2,
  correct: 3,
  /** Per card rating. */
  card: 1,
  /** Per warmup task solved for the first time. */
  task: 10,
  /** Per item completed for the first time. */
  complete: 20,
  /** For winning a live game (the player's team ranked first). */
  win: 50,
} as const;

/** At most this much XP per item and day, so repeating easy things doesn't farm XP. */
export const DAILY_ITEM_CAP = 150;
export const DAYS_KEPT = 400;

export function mergeGameChanges(a: GameChange | undefined, b: GameChange | undefined): GameChange | undefined {
  if (!a || !b) return a ?? b;
  const topics = { ...a.topics };
  for (const [topic, { c, n }] of Object.entries(b.topics ?? {})) topics[topic] = { c: (topics[topic]?.c ?? 0) + c, n: (topics[topic]?.n ?? 0) + n };
  return {
    xp: (a.xp ?? 0) + (b.xp ?? 0),
    practice: a.practice || b.practice,
    ...(a.topics || b.topics ? { topics } : {}),
    ...(a.live || b.live ? { live: [...new Set([...(a.live ?? []), ...(b.live ?? [])])] } : {}),
    ...(a.games || b.games ? { games: { ...a.games, ...b.games } } : {}),
  };
}

/**
 * A submitted quiz: XP per answered question (more when right) and, per topic, how many scorable
 * questions were right (a question's own topics, or the quiz's).
 */
export function quizPractice(
  questions: readonly { id: string; topics?: readonly string[] }[],
  quizTopics: readonly string[],
  results: Readonly<Record<string, { answered: boolean; scorable: boolean; correct?: boolean }>>,
): GameChange {
  let xp = 0;
  const topics: Record<string, { c: number; n: number }> = {};
  for (const q of questions) {
    const r = results[q.id];
    if (!r?.answered) continue;
    xp += XP.answer + (r.correct ? XP.correct : 0);
    if (!r.scorable) continue;
    for (const topic of q.topics?.length ? q.topics : quizTopics) {
      const t = (topics[topic] ??= { c: 0, n: 0 });
      t.n++;
      if (r.correct) t.c++;
    }
  }
  return { xp, practice: true, ...(Object.keys(topics).length ? { topics } : {}) };
}

// ---- Days (the student's local time zone) ----

const pad = (n: number) => String(n).padStart(2, '0');

/** The local day of a time, as YYYY-MM-DD. */
export function localDay(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Noon of a local day (safe from daylight-saving shifts at midnight). */
const noonOf = (day: string) => {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d, 12);
};

export const addDays = (day: string, n: number) => {
  const d = noonOf(day);
  d.setDate(d.getDate() + n);
  return localDay(d.getTime());
};

/** The Monday of the day's week. */
const weekOf = (day: string) => addDays(day, -((noonOf(day).getDay() + 6) % 7));

/**
 * The current streak: practice days in a row up to today (or yesterday, while today is still
 * open). One missing day per week (Monday to Sunday) is bridged by a "freeze".
 */
export function streakOf(days: readonly string[], today: string): { current: number; frozen: string[] } {
  const practised = new Set(days);
  const usedWeeks = new Set<string>();
  const frozen: string[] = [];
  let cursor = practised.has(today) ? today : addDays(today, -1);
  let current = 0;
  for (;;) {
    if (practised.has(cursor)) {
      current++;
      cursor = addDays(cursor, -1);
      continue;
    }
    const before = addDays(cursor, -1);
    if (practised.has(before) && !usedWeeks.has(weekOf(cursor))) {
      usedWeeks.add(weekOf(cursor));
      frozen.push(cursor);
      cursor = before;
      continue;
    }
    return { current, frozen };
  }
}

// ---- Applying practice ----

/**
 * The game after a practice action on item `key` at time `at`. `completed` is true when the item
 * was completed for the first time (worth XP.complete). XP is capped per item and day.
 */
export function applyPractice(game: Game, key: string, change: GameChange, completed: boolean, at: number): { game: Game; gained: number } {
  const day = localDay(at);
  const used = game.cap[key]?.d === day ? game.cap[key].xp : 0;
  const offered = Math.max(0, (change.xp ?? 0) + (completed ? XP.complete : 0));
  const gained = Math.min(offered, Math.max(0, DAILY_ITEM_CAP - used));
  const practised = change.practice || offered > 0 || !!change.live?.length || !!Object.keys(change.games ?? {}).length;

  const days = practised && !game.days.includes(day) ? [...game.days, day].sort().slice(-DAYS_KEPT) : game.days;
  const cap = Object.fromEntries(Object.entries(game.cap).filter(([, entry]) => entry.d === day));
  if (gained > 0) cap[key] = { d: day, xp: used + gained };
  const topics = { ...game.topics };
  for (const [topic, { c, n }] of Object.entries(change.topics ?? {})) topics[topic] = { c: (topics[topic]?.c ?? 0) + c, n: (topics[topic]?.n ?? 0) + n };
  const live = { ...game.live };
  for (const id of change.live ?? []) live[id] ??= day;
  const games = { ...game.games };
  for (const [id, record] of Object.entries(change.games ?? {})) games[id] ??= record;

  return {
    game: { ...game, xp: game.xp + gained, days, best: Math.max(game.best, streakOf(days, day).current), cap, topics, live, games },
    gained,
  };
}

/** XP earned today (from the cap entries). */
export const xpToday = (game: Game, today: string) => Object.values(game.cap).reduce((sum, e) => sum + (e.d === today ? e.xp : 0), 0);

// ---- Badges ----

export interface BadgeFacts {
  game: Game;
  /** The student's progress per item (summary items). */
  items: Readonly<Record<string, { type: string; completed: boolean }>>;
  /** Catalog entries the student can see (for series). */
  entries: readonly CatalogEntry[];
  today: string;
}

export function ruleMet(rule: BadgeRule, { game, items, entries, today }: BadgeFacts): boolean {
  switch (rule.type) {
    case 'completed':
      return Object.values(items).filter((i) => i.completed && (!rule.contentType || i.type === rule.contentType)).length >= rule.count;
    case 'live':
      return Object.keys(game.live).length >= rule.count;
    case 'streak':
      return Math.max(game.best, streakOf(game.days, today).current) >= rule.days;
    case 'series': {
      const series = new Map<string, CatalogEntry[]>();
      for (const e of entries) if (e.series && (!rule.series || e.series === rule.series)) series.set(e.series, [...(series.get(e.series) ?? []), e]);
      return [...series.values()].some((list) => list.every((e) => items[e.key]?.completed));
    }
    case 'topic':
      return Object.entries(game.topics).some(([topic, { c, n }]) => (!rule.topic || topic === rule.topic) && n >= rule.questions && (c / n) * 100 >= rule.percent);
    case 'xp':
      return game.xp >= rule.xp;
    case 'game':
      return Object.values(game.games).filter((g) => (!rule.mode || g.m === rule.mode) && (rule.result === 'played' || g.w)).length >= rule.count;
  }
}

/** Badges whose rule is met now but that aren't stored as earned yet. */
export const newlyEarned = (badges: readonly Badge[], facts: BadgeFacts) => badges.filter((b) => !(b.id in facts.game.badges) && ruleMet(b.rule, facts)).map((b) => b.id);
