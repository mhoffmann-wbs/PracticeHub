import { Radio } from 'lucide-react';
import type { Section } from '../../app/section';
import { LiveBanner } from './LiveBanner';

export const liveSection: Section = {
  id: 'live',
  path: 'live',
  routes: [
    { index: true, lazy: async () => ({ Component: (await import('./LiveListPage')).LiveListPage }) },
    { path: ':sessionId', lazy: async () => ({ Component: (await import('./StudentLivePage')).StudentLivePage }) },
    { path: ':sessionId/present', lazy: async () => ({ Component: (await import('./PresenterPage')).PresenterPage }) },
    { path: ':sessionId/host', lazy: async () => ({ Component: (await import('./HostPage')).HostPage }) },
    { path: ':sessionId/results', lazy: async () => ({ Component: (await import('./LiveResultsPage')).LiveResultsPage }) },
  ],
  nav: { icon: Radio, labelKey: 'nav.live', order: 15, roles: ['instructor'] },
  banner: LiveBanner,
};
