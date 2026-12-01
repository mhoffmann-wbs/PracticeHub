// Counts the seconds a student actually spends on an item: the tab is visible and they did
// something (scrolled, typed, clicked, moved the pointer) within the last minute. Pure logic,
// driven by tick() once per second; useActiveTime wires it to the browser.

export const IDLE_AFTER_MS = 60_000;

export interface ActiveTimerOptions {
  now?: () => number;
  isVisible?: () => boolean;
  idleAfterMs?: number;
}

export function createActiveTimer({ now = Date.now, isVisible = () => true, idleAfterMs = IDLE_AFTER_MS }: ActiveTimerOptions = {}) {
  let lastInteraction = now();
  let seconds = 0;
  return {
    interact() {
      lastInteraction = now();
    },
    /** Call once per second. */
    tick() {
      if (isVisible() && now() - lastInteraction < idleAfterMs) seconds++;
    },
    /** Returns the seconds counted since the last take() and resets the count. */
    take() {
      const counted = seconds;
      seconds = 0;
      return counted;
    },
  };
}
