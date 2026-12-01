import { describe, expect, it } from 'vitest';
import i18n from '../i18n';
import { formatDuration, formatRelative } from './format';

const t = i18n.getFixedT('en');

describe('formatDuration', () => {
  it('rounds to minutes and switches to hours', () => {
    expect(formatDuration(0, t)).toBe('0 min');
    expect(formatDuration(20, t)).toBe('< 1 min');
    expect(formatDuration(12 * 60 + 10, t)).toBe('12 min');
    expect(formatDuration(2 * 3600, t)).toBe('2 h');
    expect(formatDuration(2 * 3600 + 5 * 60, t)).toBe('2 h 5 min');
  });
});

describe('formatRelative', () => {
  const now = new Date('2026-12-01T12:00:00Z').getTime();
  it('describes recent times relative to now', () => {
    expect(formatRelative(new Date(now - 10_000), 'en', now)).toBe('now');
    expect(formatRelative(new Date(now - 5 * 60_000), 'en', now)).toBe('5 minutes ago');
    expect(formatRelative(new Date(now - 86_400_000), 'en', now)).toBe('yesterday');
    expect(formatRelative(new Date(now - 3 * 86_400_000), 'de', now)).toBe('vor 3 Tagen');
    expect(formatRelative(new Date('2026-09-15T12:00:00Z'), 'en', now)).toBe('Sep 15, 2026');
  });
});
