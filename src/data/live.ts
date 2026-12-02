import { useEffect, useState } from 'react';

export type Live<T> = { status: 'loading' } | { status: 'ready'; data: T } | { status: 'error' };

/**
 * A Firestore listener as React state; re-subscribes when `deps` change. A refused listener is
 * started again up to `retries` times (2, 4, 8 … seconds later) before it reports the error.
 */
export function useLive<T>(subscribe: ((next: (value: T) => void, fail: () => void) => () => void) | undefined, deps: unknown[], retries = 0): Live<T> {
  const [state, setState] = useState<{ deps: unknown[]; value: Live<T> }>({ deps, value: { status: 'loading' } });
  const [attempt, setAttempt] = useState<{ deps: unknown[]; n: number }>({ deps, n: 0 });
  const tries = attempt.deps.length === deps.length && attempt.deps.every((d, i) => d === deps[i]) ? attempt.n : 0;
  useEffect(() => {
    if (!subscribe) return;
    let timer: number | undefined;
    const stop = subscribe(
      (data) => setState({ deps, value: { status: 'ready', data } }),
      () => {
        if (tries < retries) timer = window.setTimeout(() => setAttempt({ deps, n: tries + 1 }), 2000 * 2 ** tries);
        else setState({ deps, value: { status: 'error' } });
      },
    );
    return () => {
      stop();
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tries]);
  const fresh = state.deps.length === deps.length && state.deps.every((d, i) => d === deps[i]);
  return fresh ? state.value : { status: 'loading' };
}
