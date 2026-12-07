import { Flag } from 'lucide-react';
import type { Section } from '../../app/section';
import { OpenReportsBadge } from './OpenReportsBadge';

export const reportsSection: Section = {
  id: 'reports',
  path: 'reports',
  routes: [
    { index: true, lazy: async () => ({ Component: (await import('./InboxPage')).InboxPage }) },
    { path: 'mine', lazy: async () => ({ Component: (await import('./MyReportsPage')).MyReportsPage }) },
  ],
  nav: { icon: Flag, labelKey: 'nav.reports', order: 93, roles: ['instructor'], badge: OpenReportsBadge },
};
