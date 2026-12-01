import { ShieldAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useSession } from '../../data/session';
import { EmptyState } from '../../ui/EmptyState';

/** Instructor-only pages. The Firestore rules enforce this; the check here only explains it. */
export function RequireInstructor({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const session = useSession();
  if (session.status === 'signedIn' && session.role === 'instructor') return <>{children}</>;
  return (
    <EmptyState icon={<ShieldAlert size={28} />} title={t('batch.instructorsOnly')} headingLevel={1}>
      <p>{session.status === 'disabled' ? t('account.disabled') : t('batch.instructorsOnlyHint')}</p>
    </EmptyState>
  );
}
