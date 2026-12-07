import { ClipboardPen } from 'lucide-react';
import type { Section } from '../../app/section';
import { ReviewsBadge } from './ReviewsBadge';

// Instructors: submissions to the assignments they review, waiting for a rating (step 35's
// "To review" list, in its own navigation entry). The review pages stay under /assignments.
export const reviewsSection: Section = {
  id: 'reviews',
  path: 'reviews',
  routes: [{ index: true, lazy: async () => ({ Component: (await import('./ReviewsPage')).ReviewsPage }) }],
  nav: { icon: ClipboardPen, labelKey: 'nav.reviews', order: 92, roles: ['instructor'], badge: ReviewsBadge },
};
