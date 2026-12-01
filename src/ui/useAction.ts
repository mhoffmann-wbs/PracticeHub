import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toAppError } from '../data/errors';

export type ActionResult<T> = { ok: true; value: T } | { ok: false };

/**
 * Runs an async action with pending and error state for forms and buttons. Errors become a
 * translated message (errors.<key>) in `error`.
 */
export function useAction() {
  const { t } = useTranslation();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  const run = useCallback(
    async <T>(action: () => Promise<T>): Promise<ActionResult<T>> => {
      setPending(true);
      setError(undefined);
      try {
        return { ok: true, value: await action() };
      } catch (err) {
        const { key } = toAppError(err);
        // Closing a sign-in popup isn't an error worth showing.
        if (key !== 'cancelled') setError(t(`errors.${key}`));
        return { ok: false };
      } finally {
        setPending(false);
      }
    },
    [t],
  );

  return { pending, error, run, clearError: useCallback(() => setError(undefined), []) };
}
