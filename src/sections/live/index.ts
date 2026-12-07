import { Radio } from 'lucide-react';
import { PUBLIC_ROUTE, type Section } from '../../app/section';
import { LiveBanner } from './LiveBanner';

export const liveSection: Section = {
  id: 'live',
  path: 'live',
  routes: [
    { index: true, lazy: async () => ({ Component: (await import('./LiveListPage')).LiveListPage }) },
    // Public (step 39): visitors of a public session join here without an account; others sign in from it.
    { path: ':sessionId', handle: PUBLIC_ROUTE, lazy: async () => ({ Component: (await import('./StudentLivePage')).StudentLivePage }) },
    { path: ':sessionId/present', lazy: async () => ({ Component: (await import('./PresenterPage')).PresenterPage }) },
    { path: ':sessionId/host', lazy: async () => ({ Component: (await import('./HostPage')).HostPage }) },
    { path: ':sessionId/results', lazy: async () => ({ Component: (await import('./LiveResultsPage')).LiveResultsPage }) },
  ],
  nav: { icon: Radio, labelKey: 'nav.live', order: 15, roles: ['instructor'] },
  banner: LiveBanner,
};
