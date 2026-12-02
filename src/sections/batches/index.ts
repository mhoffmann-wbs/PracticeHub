import { Users } from 'lucide-react';
import type { Section } from '../../app/section';

export const batchesSection: Section = {
  id: 'batches',
  path: 'batches',
  routes: [
    { index: true, lazy: async () => ({ Component: (await import('./BatchListPage')).BatchListPage }) },
    { path: ':batchId', lazy: async () => ({ Component: (await import('./BatchPage')).BatchOverviewPage }) },
    { path: ':batchId/topics', lazy: async () => ({ Component: (await import('./BatchPage')).BatchTopicsPage }) },
    { path: ':batchId/manage', lazy: async () => ({ Component: (await import('./BatchPage')).BatchManagePage }) },
    { path: ':batchId/students/:uid', lazy: async () => ({ Component: (await import('./dashboard/StudentPage')).StudentPage }) },
    { path: ':batchId/items/:key', lazy: async () => ({ Component: (await import('./dashboard/ItemPage')).ItemPage }) },
    { path: ':batchId/assignments/:assignmentId', lazy: async () => ({ Component: (await import('./AssignmentResultsPage')).AssignmentResultsPage }) },
  ],
  nav: { icon: Users, labelKey: 'nav.batches', order: 90, roles: ['instructor'] },
};
