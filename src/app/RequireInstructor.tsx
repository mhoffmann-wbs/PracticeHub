import { ShieldAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useSession, type Session } from '../data/session';
import { EmptyState } from '../ui/EmptyState';

/** Instructor-only pages. The Firestore rules enforce this; the check here only explains it. */
export function RequireInstructor({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const session = useSession();
  if (isInstructor(session)) return <>{children}</>;
  return (
    <EmptyState icon={<ShieldAlert size={28} />} title={t('batch.instructorsOnly')} headingLevel={1}>
      <p>{session.status === 'disabled' ? t('account.disabled') : t('batch.instructorsOnlyHint')}</p>
    </EmptyState>
  );
}

export const isInstructor = (session: Session) => session.status === 'signedIn' && session.role === 'instructor';

/** Shows `children` only to instructors (for buttons like "Edit"); renders nothing otherwise. */
export function InstructorOnly({ children }: { children: ReactNode }) {
  return isInstructor(useSession()) ? <>{children}</> : null;
}
