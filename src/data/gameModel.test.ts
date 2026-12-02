import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Badge } from '../content/badgeSchema';
import type { CatalogEntry } from '../content/schema';
import { addDays, applyPractice, DAILY_ITEM_CAP, EMPTY_GAME, localDay, mergeGameChanges, newlyEarned, quizPractice, ruleMet, streakOf, XP, xpToday, type BadgeFacts, type Game } from './gameModel';

const at = (day: string, hour = 10) => {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d, hour).getTime();
};

describe('local days', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("uses the student's time zone, not UTC", () => {
    const lateEvening = Date.UTC(2026, 11, 2, 23, 30);
    vi.stubEnv('TZ', 'Europe/Berlin');
    expect(localDay(lateEvening)).toBe('2026-12-03');
    vi.stubEnv('TZ', 'America/New_York');
    expect(localDay(lateEvening)).toBe('2026-12-02');
  });

  it('adds days across months and daylight-saving changes', () => {
    vi.stubEnv('TZ', 'Europe/Berlin');
    expect(addDays('2026-03-28', 1)).toBe('2026-03-29');
    expect(addDays('2026-03-29', 1)).toBe('2026-03-30');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
});

describe('streakOf', () => {
  // 2026-11-30 is a Monday.
  it('counts days in a row up to today', () => {
    expect(streakOf(['2026-11-30', '2026-12-01', '2026-12-02'], '2026-12-02').current).toBe(3);
  });

  it("keeps yesterday's streak while today is still open", () => {
    expect(streakOf(['2026-11-30', '2026-12-01'], '2026-12-02').current).toBe(2);
  });

  it('bridges one missing day per week with a freeze', () => {
    const result = streakOf(['2026-11-30', '2026-12-02', '2026-12-03'], '2026-12-03');
    expect(result).toEqual({ current: 3, frozen: ['2026-12-01'] });
  });

  it('allows only one freeze per week', () => {
    // Missing Tuesday and Thursday of the same week: Thursday is frozen, Tuesday breaks the streak.
    expect(streakOf(['2026-11-30', '2026-12-02', '2026-12-04'], '2026-12-04')).toEqual({ current: 2, frozen: ['2026-12-03'] });
  });

  it('allows a freeze in each week', () => {
    // Missing Sunday 2026-11-29 (week of 23 Nov) and Wednesday 2026-12-02 (week of 30 Nov).
    const days = ['2026-11-27', '2026-11-28', '2026-11-30', '2026-12-01', '2026-12-03'];
    expect(streakOf(days, '2026-12-03')).toEqual({ current: 5, frozen: ['2026-12-02', '2026-11-29'] });
  });

  it('keeps the streak alive when yesterday is frozen and today is still open', () => {
    expect(streakOf(['2026-11-30', '2026-12-01'], '2026-12-03').current).toBe(2);
  });

  it('breaks after two missing days', () => {
    expect(streakOf(['2026-11-30', '2026-12-01'], '2026-12-04').current).toBe(0);
    expect(streakOf([], '2026-12-04').current).toBe(0);
  });
});

describe('applyPractice', () => {
  it('gives XP, records the day and updates the best streak', () => {
    const { game, gained } = applyPractice({ ...EMPTY_GAME, days: ['2026-12-01'], best: 1 }, 'quiz:a', { xp: 12 }, false, at('2026-12-02'));
    expect(gained).toBe(12);
    expect(game).toMatchObject({ xp: 12, days: ['2026-12-01', '2026-12-02'], best: 2, cap: { 'quiz:a': { d: '2026-12-02', xp: 12 } } });
  });

  it('adds XP for completing an item', () => {
    expect(applyPractice(EMPTY_GAME, 'material:a', {}, true, at('2026-12-02')).gained).toBe(XP.complete);
  });

  it('caps XP per item and day, and starts afresh the next day', () => {
    let game: Game = EMPTY_GAME;
    let total = 0;
    for (let i = 0; i < 10; i++) {
      const r = applyPractice(game, 'quiz:a', { xp: 25 }, false, at('2026-12-02', 9 + i));
      game = r.game;
      total += r.gained;
    }
    expect(total).toBe(DAILY_ITEM_CAP);
    // Another item still earns XP the same day.
    expect(applyPractice(game, 'quiz:b', { xp: 25 }, false, at('2026-12-02', 20)).gained).toBe(25);
    const next = applyPractice(game, 'quiz:a', { xp: 25 }, false, at('2026-12-03'));
    expect(next.gained).toBe(25);
    // Yesterday's cap entries are dropped.
    expect(next.game.cap).toEqual({ 'quiz:a': { d: '2026-12-03', xp: 25 } });
  });

  it('counts a practice action without XP as a practice day', () => {
    const { game, gained } = applyPractice(EMPTY_GAME, 'quiz:a', { practice: true }, false, at('2026-12-02'));
    expect(gained).toBe(0);
    expect(game.days).toEqual(['2026-12-02']);
  });

  it('does not count merely opening an item', () => {
    expect(applyPractice(EMPTY_GAME, 'quiz:a', {}, false, at('2026-12-02')).game.days).toEqual([]);
  });

  it('adds topic tallies and live sessions', () => {
    const first = applyPractice(EMPTY_GAME, 'quiz:a', { topics: { sql: { c: 3, n: 4 } }, live: ['s1'] }, false, at('2026-12-02')).game;
    const second = applyPractice(first, 'quiz:a', { topics: { sql: { c: 1, n: 1 }, python: { c: 0, n: 2 } }, live: ['s1'] }, false, at('2026-12-03')).game;
    expect(second.topics).toEqual({ sql: { c: 4, n: 5 }, python: { c: 0, n: 2 } });
    expect(second.live).toEqual({ s1: '2026-12-02' });
  });

  it('sums XP earned today', () => {
    const game: Game = { ...EMPTY_GAME, cap: { a: { d: '2026-12-02', xp: 10 }, b: { d: '2026-12-02', xp: 5 }, c: { d: '2026-12-01', xp: 50 } } };
    expect(xpToday(game, '2026-12-02')).toBe(15);
  });
});

describe('quizPractice', () => {
  it('gives XP per answer and tallies scorable questions by topic', () => {
    const questions = [{ id: 'a' }, { id: 'b', topics: ['joins'] }, { id: 'c' }, { id: 'd' }];
    const results = {
      a: { answered: true, scorable: true, correct: true },
      b: { answered: true, scorable: true, correct: false },
      c: { answered: true, scorable: false },
      d: { answered: false, scorable: true, correct: false },
    };
    expect(quizPractice(questions, ['sql'], results)).toEqual({ xp: 3 * XP.answer + XP.correct, practice: true, topics: { sql: { c: 1, n: 1 }, joins: { c: 0, n: 1 } } });
  });
});

describe('mergeGameChanges', () => {
  it('adds XP and topics and keeps live sessions once', () => {
    expect(mergeGameChanges({ xp: 2, topics: { sql: { c: 1, n: 1 } }, live: ['s'] }, { xp: 5, practice: true, topics: { sql: { c: 0, n: 1 } }, live: ['s'] })).toEqual({
      xp: 7,
      practice: true,
      topics: { sql: { c: 1, n: 2 } },
      live: ['s'],
    });
    expect(mergeGameChanges(undefined, { xp: 1 })).toEqual({ xp: 1 });
  });
});

describe('badges', () => {
  const entry = (key: string, series?: string) => ({ key, type: key.split(':')[0]!, id: key.split(':')[1]!, series }) as CatalogEntry;
  const facts = (over: Partial<BadgeFacts> = {}): BadgeFacts => ({ game: EMPTY_GAME, items: {}, entries: [], today: '2026-12-02', ...over });

  it('counts completed items, by type or all', () => {
    const items = { 'quiz:a': { type: 'quiz', completed: true }, 'quiz:b': { type: 'quiz', completed: false }, 'cards:c': { type: 'cards', completed: true } };
    expect(ruleMet({ type: 'completed', contentType: 'quiz', count: 1 }, facts({ items }))).toBe(true);
    expect(ruleMet({ type: 'completed', contentType: 'quiz', count: 2 }, facts({ items }))).toBe(false);
    expect(ruleMet({ type: 'completed', count: 2 }, facts({ items }))).toBe(true);
  });

  it('uses the best or current streak', () => {
    expect(ruleMet({ type: 'streak', days: 3 }, facts({ game: { ...EMPTY_GAME, best: 3 } }))).toBe(true);
    expect(ruleMet({ type: 'streak', days: 3 }, facts({ game: { ...EMPTY_GAME, days: ['2026-11-30', '2026-12-01', '2026-12-02'] } }))).toBe(true);
    expect(ruleMet({ type: 'streak', days: 7 }, facts({ game: { ...EMPTY_GAME, best: 6 } }))).toBe(false);
  });

  it('needs every item of a series', () => {
    const entries = [entry('warmup:a', 'sql'), entry('warmup:b', 'sql'), entry('warmup:c', 'py')];
    const items = { 'warmup:a': { type: 'warmup', completed: true }, 'warmup:c': { type: 'warmup', completed: true } };
    expect(ruleMet({ type: 'series', series: 'sql' }, facts({ entries, items }))).toBe(false);
    expect(ruleMet({ type: 'series' }, facts({ entries, items }))).toBe(true);
  });

  it('needs enough questions and correctness in a topic', () => {
    const game = { ...EMPTY_GAME, topics: { sql: { c: 16, n: 20 }, python: { c: 10, n: 10 } } };
    expect(ruleMet({ type: 'topic', percent: 80, questions: 20 }, facts({ game }))).toBe(true);
    expect(ruleMet({ type: 'topic', topic: 'python', percent: 80, questions: 20 }, facts({ game }))).toBe(false);
    expect(ruleMet({ type: 'topic', topic: 'sql', percent: 85, questions: 20 }, facts({ game }))).toBe(false);
  });

  it('lists badges earned but not stored yet', () => {
    const badge = (id: string, rule: Badge['rule']) => ({ id, rule }) as Badge;
    const game = { ...EMPTY_GAME, xp: 120, live: { s: '2026-12-01' }, badges: { live: 1 } };
    expect(newlyEarned([badge('live', { type: 'live', count: 1 }), badge('xp', { type: 'xp', xp: 100 }), badge('xp2', { type: 'xp', xp: 500 })], facts({ game }))).toEqual(['xp']);
  });
});

describe('live games', () => {
  it('records each game once, counts as practice, and earns game badges', () => {
    const at = new Date(2026, 11, 2, 10).getTime();
    const { game } = applyPractice(EMPTY_GAME, 'quiz:x', { games: { s1: { m: 'teams', w: true } }, xp: XP.win }, false, at);
    expect(game.games).toEqual({ s1: { m: 'teams', w: true } });
    expect(game.days).toEqual(['2026-12-02']);
    // A second report of the same session doesn't change the record.
    expect(applyPractice(game, 'quiz:x', { games: { s1: { m: 'teams', w: false } } }, false, at).game.games.s1).toEqual({ m: 'teams', w: true });
    expect(mergeGameChanges({ games: { s1: { m: 'teams', w: true } } }, { games: { s2: { m: 'teams', w: false } } })?.games).toEqual({ s1: { m: 'teams', w: true }, s2: { m: 'teams', w: false } });

    const facts = { game: { ...EMPTY_GAME, games: { s1: { m: 'teams', w: true }, s2: { m: 'teams', w: false } } }, items: {}, entries: [], today: '2026-12-02' };
    expect(ruleMet({ type: 'game', result: 'played', count: 2 }, facts)).toBe(true);
    expect(ruleMet({ type: 'game', result: 'won', count: 2 }, facts)).toBe(false);
    expect(ruleMet({ type: 'game', mode: 'board', result: 'played', count: 1 }, facts)).toBe(false);
  });
});
