import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const calls: string[] = [];
vi.mock('firebase/firestore', async (importOriginal) => ({
  ...(await importOriginal<typeof import('firebase/firestore')>()),
  disableNetwork: vi.fn(async () => void calls.push('disable')),
  enableNetwork: vi.fn(async () => void calls.push('enable')),
}));
vi.mock('./firebase', () => ({ firebase: () => ({ db: {} }) }));

const { useReconnectOnReturn } = await import('./liveSessions');

let visibility: DocumentVisibilityState = 'visible';
function setVisibility(state: DocumentVisibilityState) {
  visibility = state;
  document.dispatchEvent(new Event('visibilitychange'));
}

describe('useReconnectOnReturn', () => {
  beforeEach(() => {
    calls.length = 0;
    visibility = 'visible';
    vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility);
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('reconnects when the page comes back after a while hidden, not after a quick switch', async () => {
    const { unmount } = renderHook(() => useReconnectOnReturn());
    setVisibility('hidden');
    vi.advanceTimersByTime(2_000);
    setVisibility('visible');
    await vi.runAllTimersAsync();
    expect(calls).toEqual([]);

    setVisibility('hidden');
    vi.advanceTimersByTime(30_000);
    setVisibility('visible');
    await vi.runAllTimersAsync();
    expect(calls).toEqual(['disable', 'enable']);

    unmount();
    setVisibility('hidden');
    vi.advanceTimersByTime(30_000);
    setVisibility('visible');
    await vi.runAllTimersAsync();
    expect(calls).toEqual(['disable', 'enable']);
  });
});
