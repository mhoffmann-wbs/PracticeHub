import { useTranslation } from 'react-i18next';
import { useSession } from '../../data/session';
import { toDoCount } from '../../data/taskModel';
import { CountBadge } from '../../ui/CountBadge';
import { peerToDo } from './peer';

/** Students: required assignments and peer reviews to do (instructors' count is on Reviews). */
export function TasksBadge() {
  const { t } = useTranslation();
  const session = useSession();
  if (session.status !== 'signedIn') return null;
  if (session.role === 'instructor' || session.guest || !session.tasks || !session.submissions) return null;
  const count = toDoCount(session.tasks, session.submissions, session.user.uid, peerToDo(session).length);
  return <CountBadge count={count} label={t('tasks.toDoCount', { count })} />;
}
