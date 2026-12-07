import { useTranslation } from 'react-i18next';
import { useSession } from '../../data/session';
import { CountBadge } from '../../ui/CountBadge';

/** Submissions waiting for the instructor's review. */
export function ReviewsBadge() {
  const { t } = useTranslation();
  const session = useSession();
  if (session.status !== 'signedIn' || session.role !== 'instructor') return null;
  const count = session.toReview ?? 0;
  return <CountBadge count={count} label={t('tasks.toReviewCount', { count })} />;
}
