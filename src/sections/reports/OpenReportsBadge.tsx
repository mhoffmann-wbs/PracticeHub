import { useTranslation } from 'react-i18next';
import { useSession } from '../../data/session';
import { CountBadge } from '../../ui/CountBadge';

/** The number of open reports on the instructors' "Reports" entry. */
export function OpenReportsBadge() {
  const { t } = useTranslation();
  const session = useSession();
  const count = session.status === 'signedIn' ? (session.openReports ?? 0) : 0;
  return <CountBadge count={count} label={t('reports.openCount', { count })} />;
}
