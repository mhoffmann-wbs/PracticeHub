import { Mic, Pencil, UserX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { openAv, removeParticipant, renameParticipant } from '../../data/liveSessions';
import type { LiveSession } from '../../data/liveModel';
import type { Participant } from '../../data/schemas';
import { Button, IconButton } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { useConfirm, usePrompt } from '../../ui/Confirm';
import { FormError } from '../../ui/Field';
import { PersonName } from '../../ui/PersonName';
import { useAction } from '../../ui/useAction';
import styles from './Live.module.css';

// The host's moderation (step 39, any session): rename an unsuitable name, remove someone for
// good, and in public sessions open voice, video and chat when they want to.

/** Who joined, each with Rename and Remove. */
export function ParticipantList({ session: s, participants }: { session: LiveSession; participants: readonly Participant[] }) {
  const { t } = useTranslation();
  const { error, run, pending } = useAction();
  const confirm = useConfirm();
  const prompt = usePrompt();
  const rename = async (p: Participant) => {
    const name = (await prompt(t('live.renamePrompt', { name: p.displayName }), { initial: p.displayName }))?.trim();
    if (name && name !== p.displayName) void run(() => renameParticipant(s, p.uid, name));
  };
  const remove = async (p: Participant) => {
    if (await confirm(t('live.removeConfirm', { name: p.displayName }), { confirmLabel: t('ui.remove'), danger: true })) void run(() => removeParticipant(s, p.uid));
  };
  return (
    <>
      <ul className={styles.moderated}>
        {participants.map((p) => (
          <li key={p.uid}>
            <PersonName name={p.displayName} guest={p.guest} />
            <IconButton label={t('live.rename', { name: p.displayName })} icon={<Pencil size={14} />} disabled={pending} onClick={() => rename(p)} />
            <IconButton label={t('live.remove', { name: p.displayName })} icon={<UserX size={14} />} disabled={pending} onClick={() => remove(p)} />
          </li>
        ))}
      </ul>
      <FormError>{error}</FormError>
    </>
  );
}

/** Public sessions start with voice, video and chat closed; the host opens them for everyone. */
export function OpenAvCard({ session: s }: { session: LiveSession }) {
  const { t } = useTranslation();
  const { error, run, pending } = useAction();
  if (!s.avOff || !s.avSecret || s.phase === 'ended') return null;
  return (
    <Card as="section" aria-labelledby="host-av-closed" className={styles.hostCard}>
      <h2 id="host-av-closed">{t('live.avClosed')}</h2>
      <p className={styles.muted}>{t('live.avClosedHint')}</p>
      <Button icon={<Mic size={16} />} disabled={pending} onClick={() => void run(() => openAv(s))}>
        {t('live.openAv')}
      </Button>
      <FormError>{error}</FormError>
    </Card>
  );
}
