import { describe, expect, it } from 'vitest';
import { deadlineOf, primaryAssignment, resultsReleased, timedStatus, type Assignment, type TimedAssignment } from './assignmentModel';

const MIN = 60_000;
const NOW = 1_000 * MIN;

const timed = (over: Partial<TimedAssignment> = {}): TimedAssignment => ({
  id: 't',
  batchId: 'b',
  contentKey: 'quiz:q',
  kind: 'timed',
  dueAt: null,
  createdBy: 'teacher',
  opensAt: NOW - 10 * MIN,
  closesAt: NOW + 30 * MIN,
  durationMin: null,
  releaseResults: 'afterClose',
  released: false,
  singleAttempt: true,
  ...over,
});

describe('timed assignments', () => {
  it('open between opensAt and closesAt', () => {
    expect(timedStatus(timed({ opensAt: NOW + 1 }), NOW)).toBe('upcoming');
    expect(timedStatus(timed(), NOW)).toBe('open');
    expect(timedStatus(timed({ closesAt: NOW }), NOW)).toBe('closed');
  });

  it('run for the duration from the start, but never past the close', () => {
    expect(deadlineOf(timed(), NOW)).toBe(NOW + 30 * MIN);
    expect(deadlineOf(timed({ durationMin: 20 }), NOW)).toBe(NOW + 20 * MIN);
    expect(deadlineOf(timed({ durationMin: 20 }), NOW + 20 * MIN)).toBe(NOW + 30 * MIN);
  });

  it('release results immediately, after the close or by hand', () => {
    expect(resultsReleased(timed({ releaseResults: 'immediately' }), NOW)).toBe(true);
    expect(resultsReleased(timed(), NOW)).toBe(false);
    expect(resultsReleased(timed(), NOW + 30 * MIN)).toBe(true);
    expect(resultsReleased(timed({ releaseResults: 'manual' }), NOW + 60 * MIN)).toBe(false);
    expect(resultsReleased(timed({ releaseResults: 'manual', released: true }), NOW)).toBe(true);
  });
});

describe('primaryAssignment', () => {
  const share = (id: string, dueAt: number | null): Assignment => ({ id, batchId: 'b', contentKey: 'quiz:q', kind: 'share', dueAt, createdBy: 'teacher' });

  it('prefers an open timed quiz, then upcoming, closed, and the earliest due share', () => {
    const closed = timed({ id: 'closed', closesAt: NOW - MIN });
    const upcoming = timed({ id: 'upcoming', opensAt: NOW + MIN, closesAt: NOW + 9 * MIN });
    const open = timed({ id: 'open' });
    const all = [share('s1', null), share('s2', NOW), closed, upcoming, open];
    expect(primaryAssignment(all, 'quiz:q', NOW)?.id).toBe('open');
    expect(primaryAssignment(all.slice(0, 4), 'quiz:q', NOW)?.id).toBe('upcoming');
    expect(primaryAssignment(all.slice(0, 3), 'quiz:q', NOW)?.id).toBe('closed');
    expect(primaryAssignment(all.slice(0, 2), 'quiz:q', NOW)?.id).toBe('s2');
    expect(primaryAssignment(all, 'quiz:other', NOW)).toBeUndefined();
  });
});
