import { lazy, Suspense } from 'react';
import { useSession } from '../../data/session';

// Mounts the badge celebration for whoever is signed in. Part of the initial bundle (a section
// banner), so the celebration itself, which reads progress from Firebase, loads lazily.

const BadgeCelebration = lazy(() => import('./BadgeCelebration'));

export function CelebrationBanner() {
  const session = useSession();
  if (session.status !== 'signedIn') return null;
  return (
    <Suspense fallback={null}>
      <BadgeCelebration key={session.user.uid} />
    </Suspense>
  );
}
