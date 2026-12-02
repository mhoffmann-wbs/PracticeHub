import { useTranslation } from 'react-i18next';
import type { HostAction, LivePhase } from '../../data/liveModel';

/** The label of the host's "Next" button. */
export function useActionLabel(action: HostAction | undefined): string {
  const { t } = useTranslation();
  if (!action) return '';
  if (action.kind === 'open') return action.index === 0 ? t('live.action.start') : t('live.action.next');
  return t(`live.action.${action.kind}`);
}

/** Phase names for the host and the session list. */
export const phaseKey = (phase: LivePhase) => `live.phase.${phase}`;
