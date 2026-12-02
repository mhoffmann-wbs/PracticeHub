import { beforeEach, describe, expect, it } from 'vitest';
import { EMPTY_GAME, XP } from './gameModel';
import { applyLocal, EMPTY_LOCAL, mergeGame, mergeItem, readLocalDetails, readLocalSummary, saveLocalBadges, writeLocal } from './guestProgress';

const NOW = new Date(2026, 11, 2, 12).getTime();

describe('guest progress', () => {
  beforeEach(() => localStorage.clear());

  it('applies changes like the Firestore writes: fields replace, time adds up, details merge', () => {
    let { summary, details } = applyLocal(EMPTY_LOCAL, {}, 'quiz:a', 'quiz', { percent: 40, addTimeSec: 30, details: { q1: 1 } }, NOW);
    ({ summary, details } = applyLocal(summary, details, 'quiz:a', 'quiz', { score: 2, maxScore: 3, addTimeSec: 12.4, details: { q2: 0 } }, NOW + 1000));
    expect(summary.items['quiz:a']).toEqual({ type: 'quiz', percent: 40, completed: false, score: 2, maxScore: 3, timeSpentSec: 42, lastActiveAt: NOW + 1000 });
    expect(summary.totalTimeSec).toBe(42);
    expect(details).toEqual({ q1: 1, q2: 0 });
  });

  it('completing an item the first time earns its XP once', () => {
    let { summary } = applyLocal(EMPTY_LOCAL, {}, 'quiz:a', 'quiz', { completed: true }, NOW);
    expect(summary.game.xp).toBe(XP.complete);
    ({ summary } = applyLocal(summary, {}, 'quiz:a', 'quiz', { completed: true }, NOW));
    expect(summary.game.xp).toBe(XP.complete);
    expect(summary.game.days).toHaveLength(1);
  });

  it('opening an item records it without practice', () => {
    const { summary } = applyLocal(EMPTY_LOCAL, {}, 'material:x', 'material', {}, NOW);
    expect(summary.items['material:x']?.percent).toBe(0);
    expect(summary.game.days).toEqual([]);
  });

  it('keeps everything in browser storage', () => {
    writeLocal('g1', 'cards:sql', 'cards', { details: { c1: { u: 1 } }, nextDueAt: 5, game: { xp: 1 } });
    expect(readLocalSummary('g1').items['cards:sql']?.nextDueAt).toBe(5);
    expect(readLocalDetails('g1', 'cards:sql')).toEqual({ c1: { u: 1 } });
    expect(readLocalSummary('g2')).toEqual(EMPTY_LOCAL);
    saveLocalBadges('g1', ['first-steps']);
    const first = readLocalSummary('g1').game.badges['first-steps'];
    saveLocalBadges('g1', ['first-steps']);
    expect(readLocalSummary('g1').game.badges['first-steps']).toBe(first);
  });
});

describe('moving guest progress to an account', () => {
  const local = { type: 'cards', percent: 30, completed: false, score: 2, maxScore: 4, timeSpentSec: 120, lastActiveAt: NOW, nextDueAt: 99 };

  it('takes everything into an account that has nothing yet', () => {
    expect(mergeItem(undefined, local, { c1: { u: 1 } })).toEqual({
      percent: 30,
      completed: false,
      score: { score: 2, maxScore: 4 },
      nextDueAt: 99,
      details: { c1: { u: 1 } },
      addTimeSec: 120,
    });
  });

  it('keeps the higher percentage and done, the newer score, and the newer entry per card', () => {
    const account = { percent: 80, completed: true, score: 3, maxScore: 4, lastActiveAt: NOW + 1, details: { c1: { u: 5 }, c2: { u: 1 }, t1: { solved: true } } };
    const merged = mergeItem(account, local, { c1: { u: 2 }, c2: { u: 9 }, c3: { u: 1 }, t1: { solved: false } });
    expect(merged).toEqual({ percent: 80, completed: true, details: { c2: { u: 9 }, c3: { u: 1 } }, addTimeSec: 120 });
  });

  it('adds up XP and topics, joins days and keeps a badge’s first time', () => {
    const account = { ...EMPTY_GAME, xp: 10, days: ['2026-11-30'], best: 1, topics: { sql: { c: 1, n: 2 } }, badges: { a: 5 } };
    const guest = { ...EMPTY_GAME, xp: 7, days: ['2026-12-01', '2026-12-02'], best: 2, topics: { sql: { c: 2, n: 2 }, ml: { c: 0, n: 1 } }, badges: { a: 3, b: 4 }, live: { s1: '2026-12-01' } };
    const merged = mergeGame(account, guest);
    expect(merged).toMatchObject({ xp: 17, days: ['2026-11-30', '2026-12-01', '2026-12-02'], best: 3, topics: { sql: { c: 3, n: 4 }, ml: { c: 0, n: 1 } }, badges: { a: 3, b: 4 }, live: { s1: '2026-12-01' } });
  });
});
