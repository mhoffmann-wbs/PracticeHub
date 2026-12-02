import { beforeEach, describe, expect, it } from 'vitest';
import { XP } from './gameModel';
import { applyLocal, EMPTY_LOCAL, readLocalDetails, readLocalSummary, saveLocalBadges, writeLocal } from './guestProgress';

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
