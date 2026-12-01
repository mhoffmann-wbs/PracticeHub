import type { Section } from '../../app/section';

// Component gallery for development (#/dev/ui). Registered only in dev builds and loaded
// lazily, so it never ends up in the production bundle.
export const devUiSection: Section = {
  id: 'dev-ui',
  path: 'dev/ui',
  routes: [{ index: true, lazy: async () => ({ Component: (await import('./DevUiPage')).DevUiPage }) }],
};
