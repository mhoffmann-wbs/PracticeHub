import { CircleHelp } from 'lucide-react';
import { PUBLIC_ROUTE, type Section } from '../../app/section';

// The tutorials for students and instructors (docs/plan/33-tutorials.md), open without an account.
export const guideSection: Section = {
  id: 'guide',
  path: 'guide',
  routes: [
    { index: true, handle: PUBLIC_ROUTE, lazy: async () => ({ Component: (await import('./GuideIndexPage')).GuideIndexPage }) },
    { path: ':audience/print', handle: PUBLIC_ROUTE, lazy: async () => ({ Component: (await import('./GuidePrintPage')).GuidePrintPage }) },
    { path: ':audience/:page', handle: PUBLIC_ROUTE, lazy: async () => ({ Component: (await import('./GuidePage')).GuidePage }) },
  ],
  nav: { icon: CircleHelp, labelKey: 'nav.guide', order: 99, roles: ['guest', 'student', 'instructor'], placement: 'top' },
};
