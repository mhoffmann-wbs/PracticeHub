import { useTranslation } from 'react-i18next';
import type { HostAction, LivePhase, LiveSession } from '../../data/liveModel';

/** The label of the host's "Next" button. */
export function useActionLabel(action: HostAction | undefined, s: LiveSession): string {
  const { t } = useTranslation();
  if (!action) return '';
  if (action.kind === 'open') return action.index === 0 ? t('live.action.start') : t('live.action.next');
  // Closing shows the results at once, unless they come at the end.
  if (action.kind === 'close' && s.settings.resultsMode === 'each') return t('live.action.reveal');
  return t(`live.action.${action.kind}`);
}

/** Phase names for the host and the session list. */
export const phaseKey = (phase: LivePhase) => `live.phase.${phase}`;
