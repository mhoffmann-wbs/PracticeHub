import { beforeEach, describe, expect, it } from 'vitest';
import { chunks, forgetItemsInBrowser, markCleanedUp, pendingCleanup } from './contentCleanupModel';
import { forgetLocalItems, readLocalDetails, readLocalSummary, writeLocal } from './guestProgress';

describe('content cleanup', () => {
  beforeEach(() => localStorage.clear());

  it('cleans up each deleted key once per part; the class part only for instructors', () => {
    expect(pendingCleanup('u1', ['quiz:a', 'cards:b'], false)).toEqual({ own: ['quiz:a', 'cards:b'], class: [] });
    markCleanedUp('u1', 'own', ['quiz:a']);
    expect(pendingCleanup('u1', ['quiz:a', 'cards:b'], true)).toEqual({ own: ['cards:b'], class: ['quiz:a', 'cards:b'] });
    markCleanedUp('u1', 'class', ['quiz:a', 'cards:b']);
    markCleanedUp('u1', 'own', ['cards:b']);
    expect(pendingCleanup('u1', ['quiz:a', 'cards:b'], true)).toEqual({ own: [], class: [] });
    expect(pendingCleanup('u2', ['quiz:a'], false)).toEqual({ own: ['quiz:a'], class: [] });
  });

  it('forgets the browser copies of deleted items and nothing else', () => {
    const keep = ['ph.progressCache.u1.quiz:ab', 'ph.attempt.quiz:b', 'ph.catalog', 'ph.guestSummary.u1', 'other.quiz:a'];
    const gone = ['ph.progressCache.u1.quiz:a', 'ph.guestItem.u1.quiz:a', 'ph.attempt.quiz:a', 'ph.warmupCode.warmup:w', 'ph.cardSelection.cards:c'];
    [...keep, ...gone].forEach((k) => localStorage.setItem(k, '1'));
    forgetItemsInBrowser(['quiz:a', 'warmup:w', 'cards:c']);
    expect(Object.keys(localStorage).sort()).toEqual([...keep].sort());
  });

  it("forgets a guest's summary lines and details of deleted items", () => {
    writeLocal('g1', 'quiz:a', 'quiz', { percent: 50, details: { q1: 1 } });
    writeLocal('g1', 'quiz:b', 'quiz', { percent: 20 });
    const summary = forgetLocalItems('g1', ['quiz:a']);
    expect(Object.keys(summary.items)).toEqual(['quiz:b']);
    expect(Object.keys(readLocalSummary('g1').items)).toEqual(['quiz:b']);
    expect(readLocalDetails('g1', 'quiz:a')).toEqual({});
  });

  it('splits values for Firestore filters', () => {
    expect(chunks([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunks([])).toEqual([]);
  });
});
