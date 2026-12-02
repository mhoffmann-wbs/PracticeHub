import { SquareTerminal } from 'lucide-react';
import type { Section } from '../../app/section';

export const warmupsSection: Section = {
  id: 'warmups',
  path: 'warmups',
  routes: [
    { index: true, lazy: async () => ({ Component: (await import('./WarmupsPage')).WarmupsPage }) },
    { path: 'import', lazy: async () => ({ Component: (await import('./ImportPage')).ImportPage }) },
    { path: 'datasets', lazy: async () => ({ Component: (await import('./DatasetsPage')).DatasetsPage }) },
    { path: 'datasets/new', lazy: async () => ({ Component: (await import('./DatasetEditor')).NewDatasetPage }) },
    { path: 'datasets/:id/edit', lazy: async () => ({ Component: (await import('./DatasetEditor')).EditDatasetPage }) },
    { path: 'repo/new', lazy: async () => ({ Component: (await import('./EditorPage')).RepoNewWarmupPage }) },
    { path: ':id/edit', lazy: async () => ({ Component: (await import('./EditorPage')).RepoEditWarmupPage }) },
    { path: ':id', lazy: async () => ({ Component: (await import('./WarmupPage')).WarmupPage }) },
  ],
  nav: { icon: SquareTerminal, labelKey: 'nav.warmups', order: 30 },
  contentTypes: [{ type: 'warmup', icon: SquareTerminal, labelKey: 'types.warmup', href: (id) => `/warmups/${id}`, listHref: '/warmups', dashboard: async () => (await import('./Dashboard')).warmupDashboard }],
  today: async () => (await import('./today')).warmupsToday,
};
