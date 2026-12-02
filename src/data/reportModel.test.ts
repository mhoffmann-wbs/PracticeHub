import { describe, expect, it } from 'vitest';
import { editorLink, groupReports, nextLimit, unseenAnswers, waitingOnPulls, WHOLE_ITEM, type Report } from './reportModel';

const report = (id: string, over: Partial<Report> = {}): Report => ({
  id,
  contentKey: 'quiz:a',
  itemId: 'q-1',
  excerpt: 'Question',
  category: 'wrong',
  message: '',
  version: 'v1',
  uid: 'ada',
  displayName: 'Ada',
  createdAt: 1000,
  status: 'open',
  reply: null,
  pull: null,
  updatedAt: 1000,
  ...over,
});

describe('groupReports', () => {
  it('groups by item, newest report first, items by their newest report', () => {
    const groups = groupReports([
      report('r1', { createdAt: 1 }),
      report('r2', { contentKey: 'cards:b', createdAt: 5 }),
      report('r3', { createdAt: 3 }),
      // Just sent, not yet stamped by the server: newest.
      report('r4', { contentKey: 'warmup:c', createdAt: null }),
    ]);
    expect(groups.map((g) => [g.contentKey, g.reports.map((r) => r.id)])).toEqual([
      ['warmup:c', ['r4']],
      ['cards:b', ['r2']],
      ['quiz:a', ['r3', 'r1']],
    ]);
  });
});

describe('unseenAnswers', () => {
  it('counts answered reports changed since the reporter last looked', () => {
    const reports = [
      report('open'),
      report('fixed', { status: 'fixed', updatedAt: 3000 }),
      report('replied', { reply: 'Looking into it', updatedAt: 4000 }),
      report('seen', { status: 'wontfix', updatedAt: 1500 }),
    ];
    expect(unseenAnswers(reports, 2000).map((r) => r.id)).toEqual(['fixed', 'replied']);
    expect(unseenAnswers(reports, 0).map((r) => r.id)).toEqual(['fixed', 'replied', 'seen']);
  });
});

describe('nextLimit', () => {
  const day = 24 * 3600_000;
  it('starts a window, counts up to 10, then refuses until the window is over', () => {
    expect(nextLimit(undefined, 0)).toEqual({ fresh: true });
    expect(nextLimit({ windowStart: 0, count: 3 }, 1000)).toEqual({ fresh: false, count: 4 });
    expect(nextLimit({ windowStart: 0, count: 10 }, day - 1)).toBeUndefined();
    expect(nextLimit({ windowStart: 0, count: 10 }, day + 1)).toEqual({ fresh: true });
  });
});

describe('waitingOnPulls', () => {
  it('collects open reports by the pull request that answers them', () => {
    const list = [report('a', { pull: 42 }), report('b', { pull: 42 }), report('c', { pull: 7 }), report('d'), report('e', { pull: 42, status: 'fixed' })];
    expect([...waitingOnPulls(list)]).toEqual([
      [42, ['a', 'b']],
      [7, ['c']],
    ]);
  });
});

describe('editorLink', () => {
  it('selects the item and carries the report ids', () => {
    expect(editorLink('/quizzes/uml', 'q-71c0', ['r1', 'r2'])).toBe('/quizzes/uml/edit?item=q-71c0&reports=r1%2Cr2');
  });

  it('selects nothing for a report on the whole item', () => {
    expect(editorLink('/material/links', WHOLE_ITEM, ['r1'])).toBe('/material/links/edit?reports=r1');
  });
});
