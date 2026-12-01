import { useEffect, useState } from 'react';

export type Live<T> = { status: 'loading' } | { status: 'ready'; data: T } | { status: 'error' };

/** A Firestore listener as React state; re-subscribes when `deps` change. */
export function useLive<T>(subscribe: ((next: (value: T) => void, fail: () => void) => () => void) | undefined, deps: unknown[]): Live<T> {
  const [state, setState] = useState<{ deps: unknown[]; value: Live<T> }>({ deps, value: { status: 'loading' } });
  useEffect(() => {
    if (!subscribe) return;
    return subscribe(
      (data) => setState({ deps, value: { status: 'ready', data } }),
      () => setState({ deps, value: { status: 'error' } }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  const fresh = state.deps.length === deps.length && state.deps.every((d, i) => d === deps[i]);
  return fresh ? state.value : { status: 'loading' };
}
