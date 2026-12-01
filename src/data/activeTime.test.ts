import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createActiveTimer } from './activeTime';

describe('active timer', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const run = (timer: ReturnType<typeof createActiveTimer>, seconds: number) => {
    for (let i = 0; i < seconds; i++) {
      vi.advanceTimersByTime(1_000);
      timer.tick();
    }
  };

  it('counts while the student is active, and stops a minute after the last interaction', () => {
    const timer = createActiveTimer({ now: () => Date.now() });
    run(timer, 30);
    expect(timer.take()).toBe(30);
    run(timer, 60);
    expect(timer.take()).toBe(29); // idle after 60 s without interaction
    timer.interact();
    run(timer, 10);
    expect(timer.take()).toBe(10);
  });

  it('does not count while the tab is hidden', () => {
    let visible = true;
    const timer = createActiveTimer({ now: () => Date.now(), isVisible: () => visible });
    run(timer, 5);
    visible = false;
    run(timer, 20);
    visible = true;
    timer.interact();
    run(timer, 5);
    expect(timer.take()).toBe(10);
    expect(timer.take()).toBe(0);
  });
});
