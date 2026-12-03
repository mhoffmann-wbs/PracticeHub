import type { SignedInSession } from '../../data/session';

// Peer reviews still to write (the nav badge, Today and the list). Light: the shell uses it.

export const peerKey = (batchId: string, taskId: string, subId: string) => `${batchId}/${taskId}/${subId}`;

/** The peer reviews the student was given in published tasks and hasn't written yet. */
export function peerToDo(session: Pick<SignedInSession, 'peerReviews' | 'peerWritten' | 'tasks'>): { batchId: string; taskId: string; subId: string }[] {
  const published = new Set((session.tasks ?? []).filter((t) => t.status === 'published').map((t) => `${t.batchId}/${t.id}`));
  const written = new Set(session.peerWritten ?? []);
  return (session.peerReviews ?? [])
    .flatMap((p) => (published.has(`${p.batchId}/${p.taskId}`) ? p.targets.map((subId) => ({ batchId: p.batchId, taskId: p.taskId, subId })) : []))
    .filter((p) => !written.has(peerKey(p.batchId, p.taskId, p.subId)));
}
